// What the mod keeps in $.state for the session. Every theme draws from the
// same progress, each in its own way.

/** The session's progress, as the scenes read it. */
export type SessionProgress = {
  /** One letter per tool call in the current turn: the tool's initial. */
  turnCalls: string[]
  /** The last finished turns, each as the letters of its tool calls, newest last. */
  prints: string[]
  /** Tool calls in this session. */
  calls: number
  /** Finished turns of the main loop that made at least one tool call. */
  turnsDone: number
  /** Clicks on the bare backdrop. */
  clicks: number
  /** Tool calls in the current turn, with no cap (turnCalls keeps only the last letters). */
  turnCount: number
  /** Whether the main loop's turn is running, from its start (before any tool call) to its end. */
  busy: boolean
  /** What time it is in an animated scene; absent, the drawing is a still one and nothing moves. */
  clock?: SceneClock
  /** claude_2's usage limits, where its runs left a reading; absent or null, nothing to draw. */
  claude2?: Claude2Gauge | null
}

/** The time an animated scene is drawn at, in seconds: its animations carry on from there. */
export type SceneClock = {
  /** Since the scene first moved. */
  at: number
  /** Since the last piece of news: a tool call, a turn that starts or ends, a click. */
  since: number
}

/** One window of claude_2's usage limit, ready to draw. */
export type QuotaGauge = {
  /** Share of the window used, 0 to 1; 0 once the window has reset since the reading. */
  used: number
  /** When the window resets, in the pixel font's words ("19:00", "FRI 09:00"); empty once it has reset. */
  resets: string
  /** The limit refuses work: the window is spent, or its status says so. */
  isBlocked: boolean
}

/**
 * claude_2's limits as its last run read them: the 5-hour and the weekly
 * window, from the rate_limit_event lines that claude2-run.ps1 logs in
 * %USERPROFILE%\.claude\claude2-runs.
 */
export type Claude2Gauge = {
  fiveHour: QuotaGauge | null
  sevenDay: QuotaGauge | null
  /** When the reading was taken, in the pixel font's words ("16:38", "MON 16:38", "03/12"). */
  readAt: string
}

declare module 'claude-code' {
  interface PluginState {
    'fantastico-themes': {
      turnCalls: Shaped<SessionProgress['turnCalls']>
      prints: Shaped<SessionProgress['prints']>
      calls: Shaped<SessionProgress['calls']>
      turnsDone: Shaped<SessionProgress['turnsDone']>
      clicks: Shaped<SessionProgress['clicks']>
      turnCount: Shaped<SessionProgress['turnCount']>
      busy: Shaped<SessionProgress['busy']>
      claude2: Shaped<Claude2Gauge | null>
      drawn: Shaped<SessionProgress>
      stillGauge: Shaped<Claude2Gauge | null>
    }
  }
}
