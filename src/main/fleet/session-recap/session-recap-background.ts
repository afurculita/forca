// Forca fork: what a chat is about, for the "since you left" recap. Its events only cover the time
// away, so without this the recap cannot say what the work is for.
import type { AgentSessionConversationOutline } from '../../../shared/agent-session/view/messages/agent-session-conversation-outline'
import type { SessionRecapSummary } from '../../../shared/fleet/session-recap/session-recap-types'
import { getStructuredAgentSessionHost } from '../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { readSessionRecap } from './session-recap-store'

const MESSAGE_MAX = 300
/** The first message, then the newest ones: the ask, and where the talk went since. */
const LATEST_MESSAGES = 4

const clip = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > MESSAGE_MAX ? `${flat.slice(0, MESSAGE_MAX - 1)}…` : flat
}

export function sessionRecapBackground(
  summary: SessionRecapSummary | undefined,
  outline: AgentSessionConversationOutline | null
): string {
  const lines: string[] = []
  if (summary) {
    lines.push(`Saved recap: ${summary.headline}`)
    if (summary.goal) {
      lines.push(`Goal: ${summary.goal}`)
    }
    for (const problem of summary.problems ?? []) {
      lines.push(`Problem: ${problem}`)
    }
  }
  const entries = outline?.entries ?? []
  const [first, ...rest] = entries
  const messages = first ? [first, ...rest.slice(-LATEST_MESSAGES)] : []
  for (const [index, entry] of messages.entries()) {
    const text = clip(entry.preview)
    if (!text) {
      continue
    }
    if (index === 1 && entries.length > messages.length) {
      lines.push('[…earlier messages left out]')
    }
    lines.push(`USER: ${text}`)
  }
  return lines.join('\n')
}

/** Never throws: a recap without background is still a recap. */
export async function readSessionRecapBackground(sessionId: string): Promise<string> {
  const [record, outline] = await Promise.all([
    readSessionRecap(sessionId).catch(() => null),
    Promise.resolve(getStructuredAgentSessionHost()?.conversationOutline(sessionId)).catch(
      () => null
    )
  ])
  return sessionRecapBackground(record?.summary, outline ?? null)
}
