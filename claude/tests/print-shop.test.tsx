import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import type { SceneClock, SessionProgress } from '../types'
import { WAVE, spaceScene } from '../hooks/black-paradox'
import { GNOMES, PILE_SIZE, findOf, gardenScene } from '../hooks/odd-rock-out'
import { REDRAW_MS, THEMES, chosenTheme, idOf, matchTheme, saveChoice } from '../hooks/register'
import { FLOOR_SORTS, POSTER_COUNT, STICK_SIZE } from '../hooks/what-da-font'

/** Records the last value the mod wrote under each state key, then lets the kit store it. */
function watchState(on: On): Map<string, unknown> {
  const latest = new Map<string, unknown>()

  on('state.set', async ($, e, next) => {
    const written = e.value as unknown as { value?: unknown } | undefined
    latest.set(String(e.key), written?.value)

    return next(e)
  })

  return latest
}

const EMPTY: SessionProgress = { turnCalls: [], prints: [], calls: 0, turnsDone: 0, clicks: 0, turnCount: 0, busy: false }
/** The scene has been moving for a while, and something just happened. */
const CLOCK: SceneClock = { at: 100, since: 0 }
const FULL: SessionProgress = {
  turnCalls: Array.from({ length: STICK_SIZE }, () => 'W'),
  prints: Array.from({ length: POSTER_COUNT }, () => 'WMWMWMWMWM'),
  calls: 99999,
  turnsDone: 9999,
  clicks: Math.max(FLOOR_SORTS, GNOMES),
  turnCount: 9999,
  busy: true,
  claude2: {
    fiveHour: { used: 1, resets: '23:59', isBlocked: true },
    sevenDay: { used: 0.004, resets: 'WED 23:59', isBlocked: false },
    readAt: '28/12',
  },
}

test('every scene, empty or full, stays under the size limit and pure vector', async () => {
  for (const theme of THEMES) {
    for (const progress of [EMPTY, FULL, { ...FULL, clock: CLOCK }, theme.still]) {
      const svg = theme.scene(progress)

      expect(svg.length < 131072).toBe(true)
      expect(svg.startsWith('<svg')).toBe(true)
      for (const refused of ['<image', 'href', 'CDATA', '&', '<!--', 'foreignObject', '@import', '@font-face', '<script', 'NaN', 'undefined']) {
        expect(svg.includes(refused)).toBe(false)
      }
    }
  }
})

test('a word of the name is enough to pick a theme', async () => {
  const named = (words: string): string | undefined => {
    const found = matchTheme(words, THEMES[1])

    return typeof found === 'string' || found === undefined ? found : idOf(found)
  }

  expect(named('odd')).toBe('odd-rock-out')
  expect(named('green')).toBe('green-inferno')
  expect(named('inferno')).toBe('green-inferno')
  expect(named('font')).toBe('what-da-font')
  expect(named('What Da Font')).toBe('what-da-font')
  expect(named('what_da_font')).toBe('what-da-font')
  expect(named('paradox')).toBe('black-paradox')
  expect(named('black')).toBe('black-paradox')
  expect(named('scratch')).toBe('scratcher')
  expect(named('simulator')).toBe('scratcher')
  expect(named('off')).toBe('off')
  expect(named('')).toBe(undefined)
  expect(named('zebra')).toBe(undefined)
  // The static version is the same words, then "static"; alone, it is the theme that is on.
  expect(named('paradox static')).toBe('black-paradox-static')
  expect(named('black-paradox-static')).toBe('black-paradox-static')
  expect(named('What Da Font Static')).toBe('what-da-font-static')
  expect(named('static')).toBe('odd-rock-out-static')
  expect(named('zebra static')).toBe(undefined)
})

test('no theme paints a look the desktop refuses', async () => {
  for (const theme of THEMES) {
    expect(theme.problems.some(line => line.startsWith("Desktop won't paint"))).toBe(false)
  }
})

test('the garden finds the key every fifth turn and fills the pile up to its size', async () => {
  expect([1, 2, 3, 4, 5, 6, 10].map(findOf)).toEqual(['penny', 'snail', 'woodlouse', 'fossil', 'key', 'penny', 'key'])
  const pebbles = (svg: string): number => svg.split('<g transform="translate(').length - 1
  const few = gardenScene({ ...EMPTY, calls: 3 })
  const many = gardenScene({ ...EMPTY, calls: PILE_SIZE + 40 })
  const most = gardenScene({ ...EMPTY, calls: PILE_SIZE })

  expect(pebbles(many)).toBe(pebbles(most))
  expect(pebbles(many) - pebbles(few)).toBe(PILE_SIZE - 3)
})

test('a tool call counts, and the end of the turn finishes it', async ($, on) => {
  // Each hook here stands for the engine beneath the mod.
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', () => ({ text: '' }))
  const state = watchState(on)

  await $.tool.call({ tool: 'Read', file_path: '/tmp/a.txt' })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(state.get('turnCalls')).toEqual(['R', 'B'])
  expect(state.get('calls')).toBe(2)

  await $.turn.complete({ answer: 'done', durationMs: 10, isAborted: false, turnId: 't1', reason: 'answer' })
  expect(state.get('turnCalls')).toEqual([])
  expect(state.get('prints')).toEqual(['RB'])
  expect(state.get('turnsDone')).toBe(1)
})

test("a subagent's turn end finishes nothing", async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', () => ({ text: '' }))
  const state = watchState(on)

  await $.tool.call({ tool: 'Grep', pattern: 'x' })
  await $.turn.complete({ answer: '', durationMs: 5, isAborted: false, turnId: 't2', agentId: 'a1', reason: 'answer' })
  expect(state.get('turnCalls')).toEqual(['G'])
  expect(state.has('prints')).toBe(false)
})

test('a static scene holds no animation at all', async () => {
  // One CSS or SMIL animation, even a stepped one, makes the desktop app redraw
  // the window at every frame: scene-kit.ts says what it costs.
  for (const theme of THEMES) {
    for (const progress of [EMPTY, FULL, theme.still]) {
      const moving = theme.scene(progress).match(/animation|@keyframes|transition|<animate|<set\b/g)
      expect(moving === null ? '' : `${theme.id}: ${moving[0]}`).toBe('')
    }
  }
})

test('an animated scene moves, and names no keyframes it lacks', async () => {
  for (const theme of THEMES) {
    const svg = theme.scene({ ...FULL, clock: CLOCK })
    const played = [...svg.matchAll(/animation:(\w+) /g)].map(match => match[1])

    expect(played.length > 5).toBe(true)
    expect(played.filter(name => !svg.includes(`@keyframes ${name}{`))).toEqual([])
  }
})

test('a scene drawn again carries on from where it was', async () => {
  const styleOf = (clock: SceneClock, selector: string): string => spaceScene({ ...EMPTY, clock }).split(`${selector}{`)[1]?.split('}')[0] ?? ''

  // The ships bob every 3 seconds: 10 seconds in, they are 1 second into the round.
  expect(styleOf({ at: 0, since: 0 }, '.bob')).toBe('animation:bob 3s ease-in-out 0s infinite')
  expect(styleOf({ at: 10, since: 0 }, '.bob')).toBe('animation:bob 3s ease-in-out -1s infinite')
  // The explosion plays with the news, and is over in a drawing made for something else.
  expect(styleOf({ at: 10, since: 0 }, '.boom')).toBe('opacity:0;animation:boom 0.9s ease-out 0s 1 both')
  expect(styleOf({ at: 10, since: 4 }, '.boom')).toBe('opacity:0;animation:boom 0.9s ease-out -4s 1 both')
})

test('the animated scene is drawn once for all that happens within REDRAW_MS, the static one never', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', () => ({ text: '' }))
  let writes = 0
  let shown: SessionProgress | undefined
  on('state.set', async ($, e, next) => {
    if (String(e.key) === 'drawn') {
      writes++
      shown = (e.value as unknown as { value: SessionProgress }).value
    }

    return next(e)
  })
  const drawn = async (scene: string): Promise<string> => {
    const ui = await $.ui.mount({ plugin: 'fantastico-themes', component: 'Backdrop', surface: 'desktop', props: { scene, plugin: 'fantastico-themes', glass: false } })
    const svg = await ui.find({ type: 'Svg' })
    await ui.unmount()

    return String(svg?.props.source)
  }
  const still = await drawn('black-paradox-static')

  await clock.advance(REDRAW_MS * 2)
  await $.turn.start({ text: 'go', turnId: 't1' })
  expect(writes).toBe(1)
  expect(shown?.busy).toBe(true)
  const started = await drawn('black-paradox')

  // Three calls at once: one more drawing, when its time comes, with all three.
  for (const path of ['a', 'b', 'c']) {
    await $.tool.call({ tool: 'Read', file_path: path })
  }
  expect(writes).toBe(1)
  await clock.advance(REDRAW_MS)
  expect(writes).toBe(2)
  expect(shown?.turnCount).toBe(3)
  expect(shown?.clock?.since).toBe(0)
  expect((await drawn('black-paradox')) === started).toBe(false)

  // The end of the turn stops the fire, and then nothing is drawn again.
  await $.turn.complete({ answer: 'done', durationMs: 10, isAborted: true, turnId: 't1', reason: 'aborted' })
  await clock.advance(REDRAW_MS)
  expect(shown?.busy).toBe(false)
  expect(writes).toBe(3)
  await clock.advance(REDRAW_MS * 10)
  expect(writes).toBe(3)

  expect((await drawn('black-paradox-static')) === still).toBe(true)
})

test('the car fires for the whole turn, and each tool call downs a ship', async () => {
  const ships = (svg: string): number => svg.split('class="ep"').length - 1
  const has = (svg: string, part: string): boolean => svg.includes(part)
  const idle = spaceScene(EMPTY)
  const started = spaceScene({ ...EMPTY, busy: true })
  const three = spaceScene({ ...EMPTY, busy: true, turnCount: 3 })
  const cleared = spaceScene({ ...EMPTY, busy: true, turnCount: WAVE })
  const next = spaceScene({ ...EMPTY, busy: true, turnCount: WAVE + 1 })

  // At rest: the whole wave, no fire.
  expect(ships(idle)).toBe(WAVE)
  expect(has(idle, 'class="fo"') || has(idle, 'class="fi"') || has(idle, 'class="boom"')).toBe(false)

  // From the turn's start, before any tool call, the car fires at the first ship.
  expect(ships(started)).toBe(WAVE)
  expect(has(started, 'class="fo"') && has(started, 'class="fi"') && has(started, 'class="jolt"')).toBe(true)
  expect(has(started, 'class="boom"')).toBe(false)

  // Three calls: three ships down, the last one blowing up, still firing.
  expect(ships(three)).toBe(WAVE - 3)
  expect(has(three, 'class="boom"') && has(three, 'class="fo"')).toBe(true)

  // A cleared wave makes way for the next, which flies in.
  expect(ships(cleared)).toBe(WAVE)
  expect(has(cleared, 'class="enter"') && has(cleared, 'class="boom"')).toBe(true)
  expect(ships(next)).toBe(WAVE - 1)
  expect(has(next, 'class="enter"')).toBe(false)

  // A turn reloaded from an older version, with letters and no count, still fires.
  expect(ships(spaceScene({ ...EMPTY, turnCalls: ['R', 'B'] }))).toBe(WAVE - 2)
})

test("the main loop's turn makes the session busy until it ends", async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', () => ({ text: '' }))
  const state = watchState(on)

  await $.turn.start({ text: '', turnId: 'sub', agentId: 'a1' })
  expect(state.has('busy')).toBe(false)

  await $.turn.start({ text: 'go', turnId: 't1' })
  expect(state.get('busy')).toBe(true)
  for (let i = 0; i < 12; i++) {
    await $.tool.call({ tool: 'Read', file_path: `/tmp/${i}.txt` })
  }
  expect(state.get('turnCount')).toBe(12)

  await $.turn.complete({ answer: 'done', durationMs: 10, isAborted: false, turnId: 't1', reason: 'answer' })
  expect(state.get('busy')).toBe(false)
  expect(state.get('turnCount')).toBe(0)
})

test('a store a crash left broken neither hides the theme nor stops the switch', async () => {
  // The test kit has no store: a stand-in whose file a crash filled with NUL bytes.
  const broken = 'store file is malformed (JSON Parse error)'
  const refuse = async (): Promise<never> => {
    throw new Error(broken)
  }
  const $ = { store: { get: refuse, set: refuse } } as unknown as Parameters<typeof chosenTheme>[0]

  expect(await chosenTheme($)).toBe(THEMES[0]?.id)
  expect(await saveChoice($, 'black-paradox')).toBe(broken)
})
