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
    }
  }
}
