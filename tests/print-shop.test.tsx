import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import type { SessionProgress } from '../types'
import { GNOMES, PILE_SIZE, findOf, gardenScene } from '../hooks/odd-rock-out'
import { THEMES, matchTheme } from '../hooks/register'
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

const EMPTY: SessionProgress = { turnCalls: [], prints: [], calls: 0, turnsDone: 0, clicks: 0 }
const FULL: SessionProgress = {
  turnCalls: Array.from({ length: STICK_SIZE }, () => 'W'),
  prints: Array.from({ length: POSTER_COUNT }, () => 'WMWMWMWMWM'),
  calls: 99999,
  turnsDone: 9999,
  clicks: Math.max(FLOOR_SORTS, GNOMES),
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
