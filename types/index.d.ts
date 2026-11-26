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
}

declare module 'claude-code' {
  interface PluginState {
    'fantastico-themes': {
      turnCalls: Shaped<SessionProgress['turnCalls']>
      prints: Shaped<SessionProgress['prints']>
      calls: Shaped<SessionProgress['calls']>
      turnsDone: Shaped<SessionProgress['turnsDone']>
      clicks: Shaped<SessionProgress['clicks']>
    }
  }
}
