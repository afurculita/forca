// Forca fork: a paused chat (fleet/plans/pause-session.md). Hold lets running work finish and starts
// nothing new; freeze stops every process of the chat at once.
export type SessionPauseLevel = 'hold' | 'freeze'

/** Why a chat could be held but not frozen: no freeze on this OS, or no process of its own here
 * (a remote or WSL agent, or a Codex server shared with other chats). */
export type SessionFreezeRefusal = 'unsupported-platform' | 'no-own-process'

export type SessionPauseState = {
  sessionId: string
  level: SessionPauseLevel
  /** Epoch ms the chat was first paused. */
  since: number
  /** Set when freeze was asked for and could not be done; the chat stays held. */
  freezeRefused?: SessionFreezeRefusal
  /** How many of the chat's Orca workers this pause covers: worker chats, plus frozen terminals. */
  workers?: number
  /** On a worker paused along with the chat that started it: that chat's session id. */
  pausedBy?: string
}
