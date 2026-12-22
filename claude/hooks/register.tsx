// Fantastico Studio themes for the Claude desktop app.
//
// Each theme turns the session into one of the studio's games, and its scene
// follows Claude's work: the mod counts tool calls and finished turns, and each
// theme draws them its own way. A click on the bare backdrop does something too.
//
// Each theme comes in two versions: the animated one, which is the default, and
// a static one, which never moves and doesn't follow the work.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeResult, Timer } from 'claude-code'

import type { Claude2Gauge, SessionProgress } from '../types'
import { blackParadox } from './black-paradox'
import { QUOTA_POLL_MS, gaugeOf, latestReading } from './claude2-quota'
import type { LogMemo } from './claude2-quota'
import { glyphFor } from './glyphs'
import { greenInferno } from './green-inferno'
import { oddRockOut } from './odd-rock-out'
import type { Theme } from './scene-kit'
import { scratcher } from './scratcher'
import { whatDaFont } from './what-da-font'

const COMMAND = 'fantastico'
const CHOICE = 'theme'
const OFF = 'off'

/** How many tool calls a turn keeps letters for, and how many finished turns are kept. */
const TURN_LETTERS = 10
const PRINTS_KEPT = 4

/**
 * The shortest time between two drawings of an animated scene. The app fades to
 * the bare ground when a backdrop changes too often, so what happens within
 * this time is drawn in one go.
 */
export const REDRAW_MS = 3000

/** How long a session's start waits for claude_2's limits before it sets the theme. */
const QUOTA_WAIT_MS = 1500

/** The themes, in the order /fantastico lists them; the first is the default. */
export const THEMES: readonly Theme[] = [whatDaFont, oddRockOut, greenInferno, blackParadox, scratcher]

/** The word that asks for a theme's static version, and the end of its id. */
const STATIC = 'static'

/** One version of a theme: the animated one, or the static one. */
export type Choice = { theme: Theme; isStatic: boolean }

/** A version's id: the scene's name, the end of its command and what the store keeps. */
export function idOf({ theme, isStatic }: Choice): string {
  return isStatic ? `${theme.id}-${STATIC}` : theme.id
}

/** Every version, in the order /fantastico lists them. */
const CHOICES: readonly Choice[] = [false, true].flatMap(isStatic => THEMES.map(theme => ({ theme, isStatic })))

function choiceOf(id: string): Choice | undefined {
  return CHOICES.find(choice => idOf(choice) === id)
}

function nameOf({ theme, isStatic }: Choice): string {
  return isStatic ? `${theme.title} (${STATIC})` : theme.title
}

// Change a shape tag when its value's meaning changes: an older value is then read as absent.
const turnCalls = atom({ plugin: 'fantastico-themes', key: 'turnCalls' } as const, [] as string[], { shape: 'turn-calls-1' })
const prints = atom({ plugin: 'fantastico-themes', key: 'prints' } as const, [] as string[], { shape: 'prints-1' })
const calls = atom({ plugin: 'fantastico-themes', key: 'calls' } as const, 0, { shape: 'calls-1' })
const turnsDone = atom({ plugin: 'fantastico-themes', key: 'turnsDone' } as const, 0, { shape: 'turns-done-1' })
const clicks = atom({ plugin: 'fantastico-themes', key: 'clicks' } as const, 0, { shape: 'clicks-1' })
const turnCount = atom({ plugin: 'fantastico-themes', key: 'turnCount' } as const, 0, { shape: 'turn-count-1' })
const busy = atom({ plugin: 'fantastico-themes', key: 'busy' } as const, false, { shape: 'busy-1' })
const claude2 = atom({ plugin: 'fantastico-themes', key: 'claude2' } as const, null as Claude2Gauge | null, { shape: 'claude2-1' })

/**
 * What the animated scene shows. It is written once for all that a tool call or
 * a turn changes, since each write makes the app load the scene again.
 */
const drawn = atom(
  { plugin: 'fantastico-themes', key: 'drawn' } as const,
  { turnCalls: [], prints: [], calls: 0, turnsDone: 0, clicks: 0, turnCount: 0, busy: false } as SessionProgress,
  { shape: 'drawn-1' },
)

/**
 * claude_2's gauge as the static scene shows it: read when that version comes
 * on, and kept. The app takes a still scene away for almost half a second to
 * put another in its place, which shows as a black gap.
 */
const stillGauge = atom({ plugin: 'fantastico-themes', key: 'stillGauge' } as const, null as Claude2Gauge | null, { shape: 'still-gauge-1' })

/** When the scene first moved, when it was last drawn and when the news it shows came, in milliseconds. */
let startedAt = 0
let drawnAt = -REDRAW_MS
let newsAt = 0
/** Something happened that no drawing shows yet. */
let hasNews = false
/** The drawing that waits for its time. */
let nextDrawing: Timer | undefined

/**
 * Brings the animated scene up to date, at once or as soon as REDRAW_MS allows.
 * `isNews` plays what a tool call, a turn or a click sets off, such as the
 * explosion; without it the scene only carries on.
 */
async function show($: EngineInterface, isNews: boolean): Promise<void> {
  const now = await $.clock.now()
  hasNews ||= isNews

  // The drawing already due will show this too.
  if (nextDrawing !== undefined) {
    return
  }
  const wait = drawnAt + REDRAW_MS - now

  if (wait <= 0) {
    return draw($, now)
  }
  nextDrawing = $.clock.after(wait, () => {
    nextDrawing = undefined
    void draw($, now + wait).catch(() => undefined)
  })
}

async function draw($: EngineInterface, now: number): Promise<void> {
  drawnAt = now
  if (hasNews) {
    newsAt = now
    hasNews = false
  }
  const clock = { at: (now - startedAt) / 1000, since: (now - newsAt) / 1000 }
  const progress: SessionProgress = {
    turnCalls: await read($, turnCalls),
    prints: await read($, prints),
    calls: await read($, calls),
    turnsDone: await read($, turnsDone),
    clicks: await read($, clicks),
    turnCount: await read($, turnCount),
    busy: await read($, busy),
    claude2: await read($, claude2),
    clock,
  }
  await update($, drawn, () => progress)
}

/** Starts the scene's clock over: with the session, and when the mod is loaded again. */
async function startClock($: EngineInterface): Promise<void> {
  nextDrawing?.cancel()
  nextDrawing = undefined
  startedAt = await $.clock.now()
  newsAt = startedAt - 3_600_000
  hasNews = false
  await draw($, startedAt)
}

/** Where claude2-run.ps1 logs claude_2's runs, once the session knows the home folder. */
let runsDir: { dir: string; sep: string } | undefined
const logMemo = new Map<string, LogMemo>()
let isPolling = false

/**
 * Reads claude_2's newest limits from its run logs and keeps what the scenes
 * draw of them. It writes only when the drawing would change.
 */
export async function pollQuota($: EngineInterface): Promise<void> {
  if (runsDir === undefined || isPolling) {
    return
  }
  isPolling = true
  try {
    const now = await $.clock.now()
    // No folder, or one that can't be read: nothing to draw.
    const reading = await latestReading($, runsDir.dir, runsDir.sep, logMemo, now).catch(() => null)
    const gauge = reading === null ? null : gaugeOf(reading, now)

    if (JSON.stringify(await read($, claude2)) !== JSON.stringify(gauge)) {
      await update($, claude2, () => gauge)
      await show($, false)
    }
  } finally {
    isPolling = false
  }
}

/** Finds the runs folder and starts looking at it; a session with no home folder draws no gauge. */
async function watchQuota($: EngineInterface): Promise<void> {
  const profile = await $.env.get('USERPROFILE')
  const home = profile ?? (await $.env.get('HOME'))

  if (home === undefined || home === '') {
    return
  }
  const sep = profile === undefined ? '/' : '\\'
  runsDir = { dir: [home, '.claude', 'claude2-runs'].join(sep), sep }
  logMemo.clear()
  await pollQuota($).catch(() => undefined)
  $.clock.every(QUOTA_POLL_MS, () => {
    void pollQuota($).catch(() => undefined)
  })
}

/** The letter a tool call sets: the first letter of the tool's own name. */
export function letterOf(tool: string): string {
  const name = tool.startsWith('mcp__') ? (tool.split('__').pop() ?? tool) : tool
  const first = name.replace(/[^A-Za-z0-9]/g, '').charAt(0)

  return first === '' ? '?' : glyphFor(first)
}

/** All the choice needs of `$`. */
type StoreAccess = { store: Pick<EngineInterface['store'], 'get' | 'set'> }

/**
 * The theme picked last time, or the first one. A store that can't be read
 * (a file a crash left half written) counts as no choice, so the theme still
 * works; saving the next choice then says what is wrong with it.
 */
export async function chosenTheme($: StoreAccess): Promise<string> {
  const stored: unknown = await $.store.get(CHOICE).catch(() => undefined)

  return typeof stored === 'string' && (stored === OFF || choiceOf(stored) !== undefined) ? stored : (THEMES[0]?.id ?? OFF)
}

/** Remembers the choice for the next session; says why when the store refuses it, and never stops the switch. */
export async function saveChoice($: StoreAccess, choice: string): Promise<string | undefined> {
  try {
    await $.store.set(CHOICE, choice)

    return undefined
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

/** The line a command adds when the choice could not be saved. */
function unsavedNote(why: string | undefined): string {
  return why === undefined ? '' : `\nIt won't be remembered next session: ${why}`
}

async function setTheme($: EngineInterface, choice: Choice): Promise<ThemeResult> {
  const { theme } = choice
  const backdrop = { scene: idOf(choice) }

  if (choice.isStatic) {
    const gauge = await read($, claude2)
    await update($, stillGauge, () => gauge)
  }
  const unpainted = theme.problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.log(`fantastico-themes: ${theme.title}: ${unpainted}`)
  }
  try {
    return await $.theme.set({ ...theme.look(true), backdrop })
  } catch (error) {
    // An older build refuses style and sound: keep colors and scene.
    $.ui.log(`fantastico-themes: ${theme.title}: full look refused (${String(error)}), setting it without style and sound`)

    return $.theme.set({ ...theme.look(false), backdrop })
  }
}

function listing(current: string): string {
  const lines = THEMES.flatMap(theme => {
    const [animated, still] = [idOf({ theme, isStatic: false }), idOf({ theme, isStatic: true })]

    return [
      `- /${commandFor(animated)}${animated === current ? ' (on)' : ''}: ${theme.blurb}`,
      `  - /${commandFor(still)}${still === current ? ' (on)' : ''}: the same scene, static`,
    ]
  })

  return [
    'Themes, animated and static:',
    ...lines,
    `- /${commandFor(OFF)}: back to the app's own look`,
    `Or /fantastico followed by a word of the name, such as /fantastico odd or /fantastico odd ${STATIC}.`,
  ].join('\n')
}

/** The command that picks one version straight away, so the typeahead lists them all. */
function commandFor(id: string): string {
  return `${COMMAND}-${id}`
}

const COMMANDS: readonly string[] = [COMMAND, ...CHOICES.map(choice => commandFor(idOf(choice))), commandFor(OFF)]

/**
 * The version a few words name: a theme's id, or a word that only one theme's
 * name starts or holds ("odd", "green", "font"), then "static" for the version
 * that doesn't move. "static" alone is the static version of the theme that is
 * on. `off` turns the theme off; an unknown or ambiguous word names nothing.
 */
export function matchTheme(words: string, current?: Theme): Choice | typeof OFF | undefined {
  const asked = words.trim().toLowerCase().replace(/[\s_]+/g, '-')

  if (asked === OFF) {
    return OFF
  }
  if (asked === STATIC) {
    return current === undefined ? undefined : { theme: current, isStatic: true }
  }
  const isStatic = asked.endsWith(`-${STATIC}`)
  const theme = themeNamed(isStatic ? asked.slice(0, -STATIC.length - 1) : asked)

  return theme === undefined ? undefined : { theme, isStatic }
}

function themeNamed(wanted: string): Theme | undefined {
  if (wanted === '') {
    return undefined
  }
  const exact = THEMES.find(theme => theme.id === wanted)
  if (exact !== undefined) {
    return exact
  }
  const spaced = wanted.replace(/-/g, ' ')
  const candidates = THEMES.filter(
    theme => theme.id.startsWith(wanted) || theme.id.split('-').some(part => part.startsWith(wanted)) || theme.title.toLowerCase().includes(spaced),
  )

  return candidates.length === 1 ? candidates[0] : undefined
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'Pick a Fantastico Studio theme, or list them',
      argumentHint: `[${THEMES.map(theme => theme.id).join(' | ')} [${STATIC}] | ${OFF}]`,
      immediate: true,
    })
    for (const choice of CHOICES) {
      await $.command.register({
        name: commandFor(idOf(choice)),
        description: `Fantastico theme ${nameOf(choice)}: ${choice.isStatic ? 'the same scene, with nothing that moves' : choice.theme.blurb}`,
        immediate: true,
      })
    }
    await $.command.register({ name: commandFor(OFF), description: "Turn the Fantastico Studio theme off, back to the app's own look", immediate: true })
    // A session that closed mid-turn would otherwise come back still working.
    await update($, busy, () => false)
    // claude_2's limits come first, for the static scene to show, but never hold the theme back.
    await Promise.race([watchQuota($).catch(() => undefined), $.clock.sleep(QUOTA_WAIT_MS)])
    await startClock($)
    const choice = choiceOf(await chosenTheme($))

    if (choice !== undefined) {
      const set = await setTheme($, choice)

      if (!set.isDrawn) {
        $.ui.log(`fantastico-themes: ${nameOf(choice)} is set but not drawn here: ${set.reason}`)
      }
    }

    return next(e)
  })

  on('command.run', { command: COMMANDS }, async ($, e) => {
    // /fantastico-odd-rock-out names its theme; /fantastico takes it as words.
    const words = e.command === COMMAND ? e.args : e.command.slice(COMMAND.length + 1)
    const choice = matchTheme(words, choiceOf(await chosenTheme($))?.theme)

    if (choice === OFF) {
      const unsaved = await saveChoice($, OFF)
      await $.theme.clear()

      return { text: `Theme off. /${commandFor(THEMES[0]?.id ?? '')} brings one back.${unsavedNote(unsaved)}` }
    }

    if (choice !== undefined) {
      const unsaved = await saveChoice($, idOf(choice))
      const set = await setTheme($, choice)
      const other = commandFor(idOf({ ...choice, isStatic: !choice.isStatic }))

      return {
        text:
          (set.isDrawn
            ? `${nameOf(choice)} is on${choice.isStatic ? '' : `: ${choice.theme.blurb}`}. /${other} is the ${choice.isStatic ? 'animated' : STATIC} version.`
            : `${nameOf(choice)} is set, but nothing draws it here: ${set.reason}`) + unsavedNote(unsaved),
      }
    }

    const asked = words.trim()

    return { text: (asked === '' ? '' : `No single theme matches "${asked}".\n`) + listing(await chosenTheme($)) }
  }).catch(($, e, next) => {
    // A command hook that fails is skipped in silence: answer with the reason instead.
    const why = next.error.kind === 'timeout' ? 'the app took too long to answer' : (next.error.message ?? 'an unknown error')

    return { text: `/${e.command} did not finish: ${why}. Run it again; if it keeps failing, start a new session.` }
  })

  // The main loop's turn has begun: Claude is at work, before any tool call.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await update($, busy, () => true)
      await show($, true)
    }

    return next(e)
  })

  // Each tool call, from the main loop or a subagent, counts.
  on('tool.call', async ($, e, next) => {
    const letter = letterOf(String(e.tool))
    await update($, turnCount, count => count + 1)
    await update($, turnCalls, set => [...set, letter].slice(-TURN_LETTERS))
    await update($, calls, count => count + 1)
    await show($, true)

    return next(e)
  })

  // At the end of the main loop's turn, a turn that did some work is finished.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)

    if (e.agentId === undefined) {
      await update($, busy, () => false)
      await update($, turnCount, () => 0)
      const set = await read($, turnCalls)

      if (set.length > 0) {
        await update($, prints, kept => [...kept, set.join('')].slice(-PRINTS_KEPT))
        await update($, turnCalls, () => [])
        await update($, turnsDone, count => count + 1)
      }
      await show($, true)
    }

    return result
  })

  // A click on the bare backdrop: what it does is the scene's. A static scene does nothing.
  on('ui.pointer', async ($, e, next) => {
    const choice = choiceOf(e.scene)

    if (choice !== undefined && !choice.isStatic && (await read($, clicks)) < choice.theme.clickLimit) {
      const { theme } = choice
      await update($, clicks, count => count + 1)
      await show($, true)

      if ((await read($, clicks)) === theme.clickLimit) {
        $.ui.toast(theme.clickDone)
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const choice = choiceOf(e.props.scene)

    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || choice === undefined) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const { theme, isStatic } = choice
    // Only the animated scene reads what changes: the static one is never drawn again.
    const progress = isStatic ? { ...theme.still, claude2: await read($, stillGauge) } : await read($, drawn)

    return <Svg source={theme.scene(progress)} alt={theme.alt} isInteractive />
  })
}
