import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import type { Claude2Gauge, SessionProgress } from '../types'
import { spaceScene } from '../hooks/black-paradox'
import { claude2Hud } from '../hooks/black-paradox-scene'
import { CHUNK, MAX_SCAN, QUOTA_POLL_MS, formatWhen, gaugeOf, latestReading, parseReading, percentText, readingOf } from '../hooks/claude2-quota'
import type { FsAccess, LogMemo } from '../hooks/claude2-quota'
import { glyphFor, textWidth } from '../hooks/glyphs'
import { quotaLevel } from '../hooks/quota-gauge'
import { REDRAW_MS, THEMES } from '../hooks/register'

const HOUR = 3600 * 1000
const NOW = Date.UTC(2026, 11, 15, 15, 40)
const HOME = 'C:\\Users\\Someone'
const DIR = `${HOME}\\.claude\\claude2-runs`

/** A rate_limit_event line as claude2-run.ps1 logs it; `at` absent, the older scripts' line with no written_at. */
function eventLine(five: number, week: number, fiveResetsAt: number, at?: number, status = 'allowed'): string {
  const windows = {
    five_hour: { utilization: five, resetsAt: Math.floor(fiveResetsAt / 1000), status },
    seven_day: { utilization: week, resetsAt: Math.floor((NOW + 90 * HOUR) / 1000), status: 'allowed' },
    seven_day_overage_included: { utilization: 0.04, resetsAt: Math.floor((NOW + 90 * HOUR) / 1000), status: 'allowed' },
  }
  const event: Record<string, unknown> = {
    type: 'rate_limit_event',
    rate_limit_info: { status, resetsAt: Math.floor(fiveResetsAt / 1000), rateLimitType: 'five_hour', unifiedWindows: windows },
    uuid: 'u',
    session_id: 's',
  }
  if (at !== undefined) {
    event.written_at = new Date(at).toISOString()
  }

  return JSON.stringify(event)
}

const SYSTEM = '{"type":"system","subtype":"init","model":"claude-opus-5-5"}'
const RESULT = '{"type":"result","subtype":"success","is_error":false}'

type Disk = Map<string, { text: string; mtimeMs: number }>

/** `$.fs` over files in memory, counting the reads; ASCII text, so a byte is a character. */
function fakeFs(disk: Disk): { access: FsAccess; reads: () => number } {
  let reads = 0
  const access = {
    fs: {
      list: async () =>
        [...disk].map(([name, file]) => ({ name, kind: 'file' as const, size: file.text.length, mtimeMs: file.mtimeMs, isLink: false })),
      read: async (path: string, options?: { offset?: number; length?: number }) => {
        reads++
        const file = disk.get(path.split('\\').pop() ?? '')
        if (file === undefined) {
          throw new Error('ENOENT')
        }
        const start = options?.offset ?? 0

        return file.text.slice(start, start + (options?.length ?? file.text.length))
      },
    },
  } as unknown as FsAccess

  return { access, reads: () => reads }
}

test('a rate_limit_event line gives both windows; any other line gives nothing', async () => {
  const at = NOW - 60_000
  const reading = parseReading(eventLine(0.2, 0.02, NOW + 2 * HOUR, at), 0)

  expect(reading?.at).toBe(at)
  expect(reading?.fiveHour).toEqual({ used: 0.2, resetsAt: Math.floor((NOW + 2 * HOUR) / 1000) * 1000, status: 'allowed' })
  expect(reading?.sevenDay?.used).toBe(0.02)

  // The older scripts wrote no written_at: the log's last change stands in.
  expect(parseReading(eventLine(0.1, 0.1, NOW + HOUR), 12345)?.at).toBe(12345)
  expect(parseReading(SYSTEM, 0)).toBe(null)
  expect(parseReading('{"type":"rate_limit_event","rate_limit_info":{"status":"allowed"}}', 0)).toBe(null)
  expect(parseReading('{"type":"assistant","message":', 0)).toBe(null)
})

test('a log is read from its end, and a line cut between two chunks is put back together', async () => {
  const older = eventLine(0.1, 0.01, NOW + HOUR, NOW - 3 * HOUR)
  const newer = eventLine(0.3, 0.05, NOW + HOUR, NOW - HOUR)
  const reply = (size: number, letter: string): string => {
    const open = '{"type":"assistant","text":"'

    return `${open}${letter.repeat(size - open.length - 2)}"}`
  }
  const disk: Disk = new Map()
  const { access } = fakeFs(disk)
  const readOne = async (lines: string[]): Promise<number | undefined> => {
    const text = lines.join('\n')
    disk.set('run.jsonl', { text, mtimeMs: NOW })

    return (await readingOf(access, `${DIR}\\run.jsonl`, text.length, NOW))?.fiveHour?.used
  }

  // After the newer event, a reply that puts the first chunk's edge 20 bytes inside the event's line.
  expect(await readOne([SYSTEM, older, newer, reply(CHUNK - 22 - RESULT.length, 'x'), RESULT])).toBe(0.3)
  // A reply longer than a chunk after it: the reply's line is carried back across chunks.
  expect(await readOne([SYSTEM, older, newer, reply(CHUNK + 1000, 'x'), RESULT])).toBe(0.3)

  // An event further back than MAX_SCAN is not looked for.
  const buried = [SYSTEM, newer, `{"type":"assistant","text":"${'y'.repeat(MAX_SCAN + 10)}"}`, RESULT].join('\n')
  disk.set('big.jsonl', { text: buried, mtimeMs: NOW })
  expect(await readingOf(access, `${DIR}\\big.jsonl`, buried.length, NOW)).toBe(null)
})

test('the newest reading wins across the logs, and an unchanged log is not read again', async () => {
  const disk: Disk = new Map([
    ['20261215-140000-aaaa.jsonl', { text: [SYSTEM, eventLine(0.1, 0.01, NOW + HOUR, NOW - 2 * HOUR), RESULT].join('\n'), mtimeMs: NOW - 2 * HOUR }],
    ['20261215-150000-bbbb.jsonl', { text: [SYSTEM, eventLine(0.25, 0.03, NOW + HOUR, NOW - HOUR), RESULT].join('\n'), mtimeMs: NOW - HOUR }],
    // A Codex run after it, and a claude_2 run that has logged no event yet.
    ['20261215-152000-cccc.jsonl', { text: '{"type":"thread.started"}\n{"type":"turn.completed"}', mtimeMs: NOW - 30 * 60_000 }],
    ['20261215-153000-dddd.jsonl', { text: SYSTEM, mtimeMs: NOW - 60_000 }],
    // A log older than the weekly window is left alone.
    ['20261201-100000-eeee.jsonl', { text: eventLine(0.9, 0.9, NOW - 300 * HOUR, NOW - 340 * HOUR), mtimeMs: NOW - 340 * HOUR }],
  ])
  const { access, reads } = fakeFs(disk)
  const memo = new Map<string, LogMemo>()

  const reading = await latestReading(access, DIR, '\\', memo, NOW)
  expect(reading?.fiveHour?.used).toBe(0.25)
  // The two newest logs and the one with the reading; the oldest needs no look.
  expect(reads()).toBe(3)

  await latestReading(access, DIR, '\\', memo, NOW + 1000)
  expect(reads()).toBe(3)

  // The running log grows and logs an event: it is read again and wins.
  disk.set('20261215-153000-dddd.jsonl', { text: [SYSTEM, eventLine(0.4, 0.06, NOW + HOUR, NOW + 2000)].join('\n'), mtimeMs: NOW + 2000 })
  expect((await latestReading(access, DIR, '\\', memo, NOW + 3000))?.fiveHour?.used).toBe(0.4)
  expect(reads()).toBe(4)
})

test("the gauge shows each window's share and reset, and a window past its reset as empty", async () => {
  const reading = parseReading(eventLine(0.2, 0.02, NOW + 2 * HOUR, NOW - 60_000), 0)
  if (reading === null) {
    throw new Error('no reading')
  }
  const before = gaugeOf(reading, NOW)

  expect(before.fiveHour).toEqual({ used: 0.2, resets: formatWhen(reading.fiveHour?.resetsAt ?? 0, NOW), isBlocked: false })
  expect(before.sevenDay?.used).toBe(0.02)
  expect(before.readAt).toBe(formatWhen(NOW - 60_000, NOW))

  const after = gaugeOf(reading, NOW + 3 * HOUR)
  expect(after.fiveHour).toEqual({ used: 0, resets: '', isBlocked: false })
  expect(after.sevenDay?.used).toBe(0.02)

  const spent = parseReading(eventLine(1, 0.5, NOW + HOUR, NOW, 'allowed'), 0)
  const refused = parseReading(eventLine(0.7, 0.5, NOW + HOUR, NOW, 'rejected'), 0)
  expect(spent === null ? null : gaugeOf(spent, NOW).fiveHour?.isBlocked).toBe(true)
  expect(refused === null ? null : gaugeOf(refused, NOW).fiveHour?.isBlocked).toBe(true)
})

test('times read as the hour within a day, the weekday within a week, the date past that', async () => {
  const pad = (n: number): string => String(n).padStart(2, '0')
  const hour = (ms: number): string => `${pad(new Date(ms).getHours())}:${pad(new Date(ms).getMinutes())}`
  const day = (ms: number): string => ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date(ms).getDay()] ?? ''

  expect(formatWhen(NOW + 2 * HOUR, NOW)).toBe(hour(NOW + 2 * HOUR))
  expect(formatWhen(NOW - 5 * HOUR, NOW)).toBe(hour(NOW - 5 * HOUR))
  expect(formatWhen(NOW + 90 * HOUR, NOW)).toBe(`${day(NOW + 90 * HOUR)} ${hour(NOW + 90 * HOUR)}`)
  const old = NOW - 9 * 24 * HOUR
  expect(formatWhen(old, NOW)).toBe(`${pad(new Date(old).getDate())}/${pad(new Date(old).getMonth() + 1)}`)
  expect([0, 0.004, 0.02, 0.2, 1].map(percentText)).toEqual(['0%', '<1%', '2%', '20%', '100%'])
})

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

test("the session reads claude_2's limits at its start and empties a window once it resets", async ($, on) => {
  const disk: Disk = new Map([
    ['20261215-150000-bbbb.jsonl', { text: [SYSTEM, eventLine(0.35, 0.04, NOW + 60_000, NOW - 5000), RESULT].join('\n'), mtimeMs: NOW - 4000 }],
  ])
  mock.env(on, { USERPROFILE: HOME })
  mock.store(on, { theme: 'black-paradox-static' })
  const clock = mock.clock(on, { now: NOW })
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'x' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'fantastico' } }))
  on('fs.list', (_, e) => {
    expect(e.path).toBe(DIR)

    return { value: [...disk].map(([name, file]) => ({ name, kind: 'file' as const, size: file.text.length, mtimeMs: file.mtimeMs, isLink: false })) }
  })
  on('fs.read', (_, e) => {
    const text = disk.get(e.path.split('\\').pop() ?? '')?.text ?? ''
    const start = e.offset ?? 0

    return { value: text.slice(start, start + (e.length ?? text.length)) }
  })
  const state = watchState(on)

  await $.session.start({ cwd: 'F:\\AI', surface: 'desktop', isInteractive: true })
  const first = state.get('claude2') as Claude2Gauge | undefined
  expect(first?.fiveHour?.used).toBe(0.35)
  expect(first?.sevenDay?.used).toBe(0.04)
  // The static scene starts with that reading, and keeps it.
  expect(state.get('stillGauge')).toEqual(first)
  state.delete('stillGauge')

  // Nothing new: the poll writes nothing, so the backdrop is not redrawn.
  state.delete('claude2')
  await clock.advance(QUOTA_POLL_MS)
  expect(state.has('claude2')).toBe(false)

  // Past the 5-hour reset the next poll empties that window.
  await clock.advance(QUOTA_POLL_MS)
  const later = state.get('claude2') as Claude2Gauge | undefined
  expect(later?.fiveHour).toEqual({ used: 0, resets: '', isBlocked: false })
  expect(later?.sevenDay?.used).toBe(0.04)
  expect(state.has('stillGauge')).toBe(false)
  await clock.advance(REDRAW_MS)
  expect((state.get('drawn') as SessionProgress | undefined)?.claude2).toEqual(later)
})

test('a session with no runs folder draws no gauge', async ($, on) => {
  mock.env(on, { USERPROFILE: HOME })
  mock.store(on, { theme: 'off' })
  mock.clock(on, { now: NOW })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'fantastico' } }))
  on('fs.list', () => {
    throw new Error('ENOENT')
  })
  const state = watchState(on)

  await $.session.start({ cwd: 'F:\\AI', surface: 'desktop', isInteractive: true })
  expect(state.get('claude2') ?? null).toBe(null)
})

const EMPTY: SessionProgress = { turnCalls: [], prints: [], calls: 0, turnsDone: 0, clicks: 0, turnCount: 0, busy: false }

test('Black Paradox draws the gauge under its HUD only when there is a reading', async () => {
  const calm: Claude2Gauge = {
    fiveHour: { used: 0.2, resets: '19:00', isBlocked: false },
    sevenDay: { used: 0.02, resets: 'FRI 09:00', isBlocked: false },
    readAt: '16:38',
  }
  const spent: Claude2Gauge = { ...calm, fiveHour: { used: 1, resets: '19:00', isBlocked: true } }

  expect(spaceScene(EMPTY).includes('class="claude2"')).toBe(false)
  expect(spaceScene({ ...EMPTY, claude2: null }).includes('class="claude2"')).toBe(false)
  const drawn = spaceScene({ ...EMPTY, claude2: calm })
  expect(drawn.includes('class="claude2"')).toBe(true)
  expect(drawn.includes('class="qalarm')).toBe(false)
  expect(spaceScene({ ...EMPTY, claude2: spent }).includes('class="qalarm qblink"')).toBe(true)

  // A missing window is left out, not drawn empty.
  const weekOnly = claude2Hud({ ...calm, fiveHour: null })
  expect(weekOnly.split('class="frame"').length - 1).toBe(1)
  expect([0, 0.49, 0.5, 0.79, 0.8, 1].map(quotaLevel)).toEqual([0, 0, 1, 1, 2, 2])
})

test('every theme draws the gauge in its own scene only when there is a reading, and a spent window blinks', async () => {
  const calm: Claude2Gauge = {
    fiveHour: { used: 0.22, resets: '20:20', isBlocked: false },
    sevenDay: { used: 0.02, resets: 'TUE 03:00', isBlocked: false },
    readAt: '16:51',
  }
  const spent: Claude2Gauge = { ...calm, fiveHour: { used: 1, resets: '19:00', isBlocked: true } }

  for (const theme of THEMES) {
    const without = theme.scene(EMPTY)
    const drawn = theme.scene({ ...EMPTY, claude2: calm })

    expect([theme.id, without.includes('class="claude2"')]).toEqual([theme.id, false])
    expect([theme.id, theme.scene({ ...EMPTY, claude2: null }) === without]).toEqual([theme.id, true])
    expect([theme.id, drawn.includes('class="claude2"')]).toEqual([theme.id, true])
    expect([theme.id, drawn.includes('qblink"')]).toEqual([theme.id, false])
    expect([theme.id, theme.scene({ ...EMPTY, claude2: spent }).includes('qblink"')]).toEqual([theme.id, true])
  }
})

test('the stroke letters measure a space narrower than a letter, and have the gauge\'s signs', async () => {
  expect(textWidth('AB', 14, 0) - textWidth('A', 14, 0)).toBe(10)
  expect(textWidth('A B', 14, 0)).toBe(textWidth('AB', 14, 0) + 6)
  expect(textWidth('', 14)).toBe(0)
  expect(textWidth('  ', 14)).toBe(0)
  expect([':', '/', '%', '<'].map(glyphFor)).toEqual([':', '/', '%', '<'])
})
