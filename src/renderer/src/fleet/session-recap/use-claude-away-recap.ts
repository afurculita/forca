// Forca fork: Claude Code's own recap when you come back to a Claude chat. Claude writes one by
// itself only in the terminal, so when the "while you were away" card shows, the chat sends
// /recap as if you typed it. Its reply shows in the chat like any /recap reply.
import { useEffect, useRef } from 'react'
import type { AgentSessionSlashCommand } from '../../../../shared/agent-session/agent-session-wire'

/** Claude chats whose CLI lists /recap; null for any other chat. */
export function claudeAwayRecapAsk(input: {
  agent: string
  sessionCommands: readonly AgentSessionSlashCommand[] | undefined
  send: (text: string) => unknown
}): (() => void) | null {
  const { agent, sessionCommands, send } = input
  if (agent !== 'claude' || !sessionCommands?.some((command) => command.name === 'recap')) {
    return null
  }
  return () => void send('/recap')
}

/**
 * One /recap per return, sent once Claude is idle and not waiting on you, so it never queues
 * behind a turn or lands on top of a question.
 */
export function useClaudeAwayRecap(input: {
  /** When you left, while the away card shows; null otherwise. */
  awaySince: number | null
  idle: boolean
  ask: (() => void) | null
}): void {
  const { awaySince, idle, ask } = input
  const asked = useRef<number | null>(null)
  useEffect(() => {
    if (awaySince === null || !idle || !ask || asked.current === awaySince) {
      return
    }
    asked.current = awaySince
    ask()
  }, [awaySince, idle, ask])
}
