import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import type { SessionProgress } from '../types'
import { WAVE, spaceScene } from '../hooks/black-paradox'
import { GNOMES, PILE_SIZE, findOf, gardenScene } from '../hooks/odd-rock-out'
import { THEMES, chosenTheme, matchTheme, saveChoice } from '../hooks/register'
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
    for (const progress of [EMPTY, FULL]) {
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
  const idOf = (words: string): string | undefined => {
    const found = matchTheme(words)

    return typeof found === 'string' ? found : found?.id
  }

  expect(idOf('odd')).toBe('odd-rock-out')
  expect(idOf('green')).toBe('green-inferno')
  expect(idOf('inferno')).toBe('green-inferno')
  expect(idOf('font')).toBe('what-da-font')
  expect(idOf('What Da Font')).toBe('what-da-font')
  expect(idOf('what_da_font')).toBe('what-da-font')
  expect(idOf('paradox')).toBe('black-paradox')
  expect(idOf('black')).toBe('black-paradox')
  expect(idOf('scratch')).toBe('scratcher')
  expect(idOf('simulator')).toBe('scratcher')
  expect(idOf('off')).toBe('off')
  expect(idOf('')).toBe(undefined)
  expect(idOf('zebra')).toBe(undefined)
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

test('every scene moves in steps on one quarter-second grid, so none is redrawn at every frame', async () => {
  const onGrid = (seconds: number): boolean => Number.isInteger(Math.abs(seconds) / 0.25)

  for (const theme of THEMES) {
    const css = [...theme.scene({ ...EMPTY, busy: true, turnCount: 1, turnCalls: ['R'] }).matchAll(/<style>(.*?)<\/style>/gs)].map(match => match[1]).join('')
    const endless = css.match(/animation:[^;}]*infinite/g) ?? []
    const times = [
      ...endless.map(rule => rule.match(/ (\d*\.?\d+)(m?s) /)),
      ...[...css.matchAll(/animation-(?:duration|delay):(-?\d*\.?\d+)(m?s)/g)],
    ].map(match => Number(match?.[1]) / (match?.[2] === 'ms' ? 1000 : 1))

    // How long each step of `steps(n)` holds: n counts between two keyframes,
    // not over the whole loop. A rule with no name of its own varies the last one.
    const keyframes = new Map([...css.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})+)\}/g)].map(match => [match[1], match[2] ?? '']))
    const holds: string[] = []
    let last = { name: '', seconds: 0, steps: 0 }
    for (const [, body = ''] of css.replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})+\}/g, '').matchAll(/\{([^{}]*)\}/g)) {
      const base = body.match(/animation:([\w-]+) (\d*\.?\d+)s steps\((\d+)\) infinite/)
      if (base) last = { name: base[1] ?? '', seconds: Number(base[2]), steps: Number(base[3]) }
      else if (/animation:/.test(body)) last = { name: '', seconds: 0, steps: 0 }
      else if (!/animation-duration/.test(body)) continue
      const seconds = Number(body.match(/animation-duration:(\d*\.?\d+)s/)?.[1] ?? last.seconds)
      const steps = Number(body.match(/animation-timing-function:steps\((\d+)\)/)?.[1] ?? last.steps)
      const marks = [...(keyframes.get(last.name) ?? '').matchAll(/([\d.%,]+)\{([^{}]*)\}/g)]
        .flatMap(([, at = '', style = '']) => at.split(',').map(mark => ({ at: Number.parseFloat(mark), steps: Number(style.match(/steps\((\d+)\)/)?.[1] ?? steps) })))
        .sort((a, b) => a.at - b.at)
      marks.slice(1).forEach((mark, i) => {
        const from = marks[i] ?? mark
        const quarters = (((mark.at - from.at) / 100) * seconds * 4) / from.steps
        if (Math.abs(quarters - Math.round(quarters)) > 1e-6) holds.push(`${theme.id}: ${last.name} ${seconds}s steps(${from.steps}) from ${from.at}%`)
      })
    }

    expect(holds).toEqual([])
    // Every scene moves; none of what moves for ever moves smoothly.
    expect(endless.length > 1).toBe(true)
    expect(endless.filter(rule => !/step/.test(rule)).map(rule => `${theme.id}: ${rule}`)).toEqual([])
    expect(times.filter(seconds => !onGrid(seconds)).map(seconds => `${theme.id}: ${seconds}s`)).toEqual([])
  }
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
