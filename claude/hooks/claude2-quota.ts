// claude_2's usage limits, for the scenes that draw them.
//
// claude2-run.ps1 (the claude2-monitor mod's script) logs each claude_2 run as
// stream-json in %USERPROFILE%\.claude\claude2-runs\<id>.jsonl, and the run's
// own rate_limit_event lines carry the account's windows: the 5-hour one and
// the weekly one, each with its share used and its reset. The newest such line
// across the runs is the reading. It counts only what claude_2 did up to that
// run: its use by hand in a terminal after it is not in it.
//
// The logs reach tens of megabytes, and the event sits near the end of a run:
// a log is read from its end, a chunk at a time, and what was found is kept
// while the file stays the same.

import type { EngineInterface } from 'claude-code'

import type { Claude2Gauge, QuotaGauge } from '../types'

/** One window as the run logged it. */
export type QuotaReading = {
  /** Share used, 0 to 1. */
  used: number
  /** When it resets, milliseconds since the epoch. */
  resetsAt: number
  /** The limit's own word: allowed, allowed_warning, rejected. */
  status: string
}

/** The windows of one rate_limit_event line, and when it was written. */
export type Claude2Reading = {
  /** Milliseconds since the epoch: the line's written_at, or the log's last change where it has none. */
  at: number
  fiveHour: QuotaReading | null
  sevenDay: QuotaReading | null
}

/** What a log held the last time it was read. */
export type LogMemo = { size: number; mtimeMs: number; reading: Claude2Reading | null }

/** How often the runs folder is looked at. */
export const QUOTA_POLL_MS = 30_000

/** How much of a log is read at a time, from its end, and the most read of one log. */
export const CHUNK = 256 * 1024
export const MAX_SCAN = 1024 * 1024

/** A log untouched for longer than the weekly window has nothing left to tell. */
const LOOKBACK_MS = 8 * 24 * 3600 * 1000

const HOUR_MS = 3600 * 1000
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function windowOf(value: unknown): QuotaReading | null {
  if (!isRecord(value) || typeof value.utilization !== 'number' || typeof value.resetsAt !== 'number') {
    return null
  }

  return {
    used: Math.min(1, Math.max(0, value.utilization)),
    resetsAt: value.resetsAt * 1000,
    status: typeof value.status === 'string' ? value.status : 'allowed',
  }
}

/** The reading of one log line, or null when the line is not a rate_limit_event with its windows. */
export function parseReading(line: string, fallbackAt: number): Claude2Reading | null {
  let event: unknown
  try {
    event = JSON.parse(line)
  } catch {
    return null
  }
  if (!isRecord(event) || event.type !== 'rate_limit_event' || !isRecord(event.rate_limit_info)) {
    return null
  }
  const windows = event.rate_limit_info.unifiedWindows
  if (!isRecord(windows)) {
    return null
  }
  const fiveHour = windowOf(windows.five_hour)
  const sevenDay = windowOf(windows.seven_day)
  if (fiveHour === null && sevenDay === null) {
    return null
  }
  const written = typeof event.written_at === 'string' ? Date.parse(event.written_at) : Number.NaN

  return { at: Number.isFinite(written) ? written : fallbackAt, fiveHour, sevenDay }
}

/** All the reader needs of `$`. */
export type FsAccess = { fs: Pick<EngineInterface['fs'], 'list' | 'read'> }

/**
 * The last reading in a log, read from its end a chunk at a time, up to
 * MAX_SCAN bytes. A line cut at a chunk's start is carried to the next chunk
 * back, which completes it.
 */
export async function readingOf($: FsAccess, path: string, size: number, mtimeMs: number): Promise<Claude2Reading | null> {
  let end = size
  let carry = ''
  let scanned = 0

  while (end > 0 && scanned < MAX_SCAN) {
    const start = Math.max(0, end - CHUNK)
    const text = (await $.fs.read(path, { offset: start, length: end - start })) + carry
    const lines = text.split('\n')
    const first = start === 0 ? 0 : 1

    for (let i = lines.length - 1; i >= first; i--) {
      const line = lines[i] ?? ''
      if (line.includes('"rate_limit_event"')) {
        const reading = parseReading(line, mtimeMs)
        if (reading !== null) {
          return reading
        }
      }
    }
    carry = start === 0 ? '' : (lines[0] ?? '')
    scanned += end - start
    end = start
  }

  return null
}

/**
 * The newest reading across the runs folder, or null when there is none.
 * Logs are taken newest change first; one last changed before the best reading
 * so far cannot hold a newer one, so the search stops there. `memo` keeps what
 * each log held while its size and time stay the same.
 */
export async function latestReading($: FsAccess, dir: string, sep: string, memo: Map<string, LogMemo>, now: number): Promise<Claude2Reading | null> {
  const logs = (await $.fs.list(dir))
    .filter(entry => entry.kind === 'file' && entry.name.endsWith('.jsonl') && now - entry.mtimeMs < LOOKBACK_MS)
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
  let best: Claude2Reading | null = null

  for (const log of logs) {
    if (best !== null && log.mtimeMs <= best.at) {
      break
    }
    let known = memo.get(log.name)
    if (known === undefined || known.size !== log.size || known.mtimeMs !== log.mtimeMs) {
      const reading = await readingOf($, `${dir}${sep}${log.name}`, log.size, log.mtimeMs).catch(() => null)
      known = { size: log.size, mtimeMs: log.mtimeMs, reading }
      memo.set(log.name, known)
    }
    if (known.reading !== null && (best === null || known.reading.at > best.at)) {
      best = known.reading
    }
  }
  for (const name of [...memo.keys()]) {
    if (!logs.some(log => log.name === name)) {
      memo.delete(name)
    }
  }

  return best
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * A time in the pixel font's words, local time: the hour within a day of now,
 * the weekday and hour within a week, the day of the month past that.
 */
export function formatWhen(ms: number, now: number): string {
  const when = new Date(ms)
  const hour = `${twoDigits(when.getHours())}:${twoDigits(when.getMinutes())}`
  const distance = Math.abs(ms - now)

  if (distance < 24 * HOUR_MS) {
    return hour
  }
  if (distance < 7 * 24 * HOUR_MS) {
    return `${DAYS[when.getDay()] ?? ''} ${hour}`
  }

  return `${twoDigits(when.getDate())}/${twoDigits(when.getMonth() + 1)}`
}

function gaugeOfWindow(window: QuotaReading | null, now: number): QuotaGauge | null {
  if (window === null) {
    return null
  }
  // Past its reset the window started again from nothing.
  if (window.resetsAt <= now) {
    return { used: 0, resets: '', isBlocked: false }
  }
  const used = Math.round(window.used * 1000) / 1000

  return { used, resets: formatWhen(window.resetsAt, now), isBlocked: used >= 1 || window.status === 'rejected' }
}

/** What the scenes draw of a reading, now. */
export function gaugeOf(reading: Claude2Reading, now: number): Claude2Gauge {
  return {
    fiveHour: gaugeOfWindow(reading.fiveHour, now),
    sevenDay: gaugeOfWindow(reading.sevenDay, now),
    readAt: formatWhen(reading.at, now),
  }
}

/** A share used as the HUD writes it: whole percent, "<1%" for a trace. */
export function percentText(used: number): string {
  const percent = Math.round(used * 100)

  return used > 0 && percent === 0 ? '<1%' : `${percent}%`
}
