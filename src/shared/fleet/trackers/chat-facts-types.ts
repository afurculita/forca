// Forca fork: what Tasks shows about a chat linked to a task: its name, agent, times, whether it
// runs now and its last recap line (fleet/plans/tasks-redesign.md, data change 4).

/** working: a turn runs; waiting: it waits on the person; idle: its agent is up between turns;
 *  stopped: no agent runs for it on this host. */
export type ChatRunState = 'working' | 'waiting' | 'idle' | 'stopped'

export type ChatFacts = {
  sessionId: string
  /** False when this host has no record of the chat; every other field is then null. */
  found: boolean
  title: string | null
  /** The agent id, such as claude or codex. */
  agent: string | null
  /** The bot whose chat it is, when it is one; absent from older hosts. */
  botName?: string | null
  /** ISO times. */
  startedAt: string | null
  lastActiveAt: string | null
  /** Time spent working, when known. */
  activeMs: number | null
  state: ChatRunState | null
  /** What it waits on (a tool to approve, a question), when `state` is waiting. */
  waitingFor: string | null
  /** False once a person closed the chat; null when that can't be told. */
  open: boolean | null
  /** The recap's newest line: what it does now, else its headline. */
  recapLine: string | null
  recapAt: string | null
}
