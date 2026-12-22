// Fantastico Studio themes for the Claude desktop app.
//
// Each theme turns the session into one of the studio's games, and its scene
// follows Claude's work: the mod counts tool calls and finished turns, and each
// theme draws them its own way. A click on the bare backdrop does something too.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeResult, Timer } from 'claude-code'

import type { Claude2Gauge } from '../types'
import { blackParadox } from './black-paradox'
import { QUOTA_POLL_MS, gaugeOf, latestReading } from './claude2-quota'
import type { LogMemo } from './claude2-quota'
import { glyphFor } from './glyphs'
import { greenInferno } from './green-inferno'
import { oddRockOut } from './odd-rock-out'
import { FRESH } from './scene-kit'
import type { Theme } from './scene-kit'
import { scratcher } from './scratcher'
import { whatDaFont } from './what-da-font'

const COMMAND = 'fantastico'
const CHOICE = 'theme'
const OFF = 'off'

/** How many tool calls a turn keeps letters for, and how many finished turns are kept. */
const TURN_LETTERS = 10
const PRINTS_KEPT = 4

/** How long a scene holds each pose while Claude works. */
export const BEAT_MS = 1000

/** The themes, in the order /fantastico lists them; the first is the default. */
export const THEMES: readonly Theme[] = [whatDaFont, oddRockOut, greenInferno, blackParadox, scratcher]

function themeOf(id: string): Theme | undefined {
  return THEMES.find(theme => theme.id === id)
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

/** The pose the scenes are drawn in: only a drawing that reads it is drawn again when it moves. */
const pose = atom({ plugin: 'fantastico-themes', key: 'pose' } as const, 0, { shape: 'pose-1' })

/** What moves the pose on, while Claude works. */
let beat: Timer | undefined

/**
 * Something just happened: the scenes show it for one beat. Then they go from
 * pose to pose for as long as Claude works, and come to rest.
 */
async function showFresh($: EngineInterface): Promise<void> {
  beat?.cancel()
  const own: Timer = $.clock.every(BEAT_MS, () => {
    void nextPose($, own).catch(() => undefined)
  })
  beat = own
  await update($, pose, () => FRESH)
}

async function nextPose($: EngineInterface, own: Timer): Promise<void> {
  const isWorking = await read($, busy)

  // Something newer happened meanwhile: its own beat goes on from there.
  if (beat !== own) {
    return
  }
  if (!isWorking) {
    own.cancel()
  }
  await update($, pose, now => (isWorking ? now + 1 : 0))
}

/** Where claude2-run.ps1 logs claude_2's runs, once the session knows the home folder. */
let runsDir: { dir: string; sep: string } | undefined
const logMemo = new Map<string, LogMemo>()
let isPolling = false

/**
 * Reads claude_2's newest limits from its run logs and keeps what the scenes
 * draw of them. It writes only when the drawing would change: each write
 * redraws the backdrop.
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

  return typeof stored === 'string' && (stored === OFF || themeOf(stored) !== undefined) ? stored : (THEMES[0]?.id ?? OFF)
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

async function setTheme($: EngineInterface, theme: Theme): Promise<ThemeResult> {
  const unpainted = theme.problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.log(`fantastico-themes: ${theme.title}: ${unpainted}`)
  }
  try {
    return await $.theme.set(theme.look(true))
  } catch (error) {
    // An older build refuses style and sound: keep colors and scene.
    $.ui.log(`fantastico-themes: ${theme.title}: full look refused (${String(error)}), setting it without style and sound`)

    return $.theme.set(theme.look(false))
  }
}

function listing(current: string): string {
  const lines = THEMES.map(theme => `- /${commandFor(theme.id)}${theme.id === current ? ' (on)' : ''}: ${theme.blurb}`)

  return ['Themes:', ...lines, `- /${commandFor(OFF)}: back to the app's own look`, 'Or /fantastico followed by a word of the name, such as /fantastico odd.'].join('\n')
}

/** The command that picks one theme straight away, so the typeahead lists every theme. */
function commandFor(id: string): string {
  return `${COMMAND}-${id}`
}

const COMMANDS: readonly string[] = [COMMAND, ...THEMES.map(theme => commandFor(theme.id)), commandFor(OFF)]

/**
 * The theme a few words name: its id, or a word that only one theme's name
 * starts or holds ("odd", "green", "font"). `off` turns the theme off; an
 * unknown or ambiguous word names nothing.
 */
export function matchTheme(words: string): Theme | typeof OFF | undefined {
  const wanted = words.trim().toLowerCase().replace(/[\s_]+/g, '-')

  if (wanted === OFF) {
    return OFF
  }
  if (wanted === '') {
    return undefined
  }
  const exact = themeOf(wanted)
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
      argumentHint: `[${THEMES.map(theme => theme.id).join(' | ')} | ${OFF}]`,
      immediate: true,
    })
    for (const theme of THEMES) {
      await $.command.register({
        name: commandFor(theme.id),
        description: `Fantastico theme ${theme.title}: ${theme.blurb}`,
        immediate: true,
      })
    }
    await $.command.register({ name: commandFor(OFF), description: "Turn the Fantastico Studio theme off, back to the app's own look", immediate: true })
    // A session that closed mid-turn would otherwise come back still working.
    await update($, busy, () => false)
    await update($, pose, () => 0)
    const theme = themeOf(await chosenTheme($))

    if (theme !== undefined) {
      const set = await setTheme($, theme)

      if (!set.isDrawn) {
        $.ui.log(`fantastico-themes: ${theme.title} is set but not drawn here: ${set.reason}`)
      }
    }
    // claude_2's limits never stop the theme.
    await watchQuota($).catch(() => undefined)

    return next(e)
  })

  on('command.run', { command: COMMANDS }, async ($, e) => {
    // /fantastico-odd-rock-out names its theme; /fantastico takes it as words.
    const words = e.command === COMMAND ? e.args : e.command.slice(COMMAND.length + 1)
    const theme = matchTheme(words)

    if (theme === OFF) {
      const unsaved = await saveChoice($, OFF)
      await $.theme.clear()

      return { text: `Theme off. /${commandFor(THEMES[0]?.id ?? '')} brings one back.${unsavedNote(unsaved)}` }
    }

    if (theme !== undefined) {
      const unsaved = await saveChoice($, theme.id)
      const set = await setTheme($, theme)

      return {
        text:
          (set.isDrawn
            ? `${theme.title} is on: ${theme.blurb}.`
            : `${theme.title} is set, but nothing draws it here: ${set.reason}`) + unsavedNote(unsaved),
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
      await showFresh($)
      await update($, busy, () => true)
    }

    return next(e)
  })

  // Each tool call, from the main loop or a subagent, counts.
  on('tool.call', async ($, e, next) => {
    const letter = letterOf(String(e.tool))
    await showFresh($)
    await update($, turnCount, count => count + 1)
    await update($, turnCalls, set => [...set, letter].slice(-TURN_LETTERS))
    await update($, calls, count => count + 1)

    return next(e)
  })

  // At the end of the main loop's turn, a turn that did some work is finished.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)

    if (e.agentId === undefined) {
      await showFresh($)
      await update($, busy, () => false)
      await update($, turnCount, () => 0)
      const set = await read($, turnCalls)

      if (set.length > 0) {
        await update($, prints, kept => [...kept, set.join('')].slice(-PRINTS_KEPT))
        await update($, turnCalls, () => [])
        await update($, turnsDone, count => count + 1)
      }
    }

    return result
  })

  // A click on the bare backdrop: what it does is the scene's.
  on('ui.pointer', async ($, e, next) => {
    const theme = themeOf(e.scene)

    if (theme !== undefined && (await read($, clicks)) < theme.clickLimit) {
      await showFresh($)
      await update($, clicks, count => count + 1)

      if ((await read($, clicks)) === theme.clickLimit) {
        $.ui.toast(theme.clickDone)
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const theme = themeOf(e.props.scene)

    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || theme === undefined) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const source = theme.scene({
      turnCalls: await read($, turnCalls),
      prints: await read($, prints),
      calls: await read($, calls),
      turnsDone: await read($, turnsDone),
      clicks: await read($, clicks),
      turnCount: await read($, turnCount),
      busy: await read($, busy),
      claude2: await read($, claude2),
      // A phone would get the whole drawing again on every beat: there it holds still.
      pose: e.surface === 'desktop' ? await read($, pose) : 0,
    })

    return <Svg source={source} alt={theme.alt} isInteractive />
  })
}
