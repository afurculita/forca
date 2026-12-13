// Forca fork: read macOS sandbox denials from `log stream --style ndjson`
// (fleet/plans/agent-rules-sandbox.md, phase 2). Pure.
import { parseAgentJournalItemKey } from '../../agent-session/journal/agent-session-journal-item-key'
import { sessionIdFromAgentSandboxTag } from './agent-sandbox-policy'

/** The kernel message's text; each profile ends its denials with its tag on a new line. */
export const SEATBELT_DENIAL_PREDICATE = 'eventMessage CONTAINS "FORCA_SBX_"'

/** The status row presentation the chat draws with "Run outside the sandbox once". */
export const AGENT_SANDBOX_DENIAL_PRESENTATION = 'fleet-sandbox-denial'
/** Prefix of a denial row's message id; the chat's session id follows it. */
export const AGENT_SANDBOX_DENIAL_ID_PREFIX = 'fleet-sandbox-denial'

export type SeatbeltDenial = {
  sessionId: string
  process: string
  action: 'read' | 'write'
  path: string
}

const DENIAL =
  /^(?:\d+ duplicate reports? for )?Sandbox: (.+?)\(\d+\) deny\(\d+\) (file-[a-z-]+\*?) (\/.*)$/

/** A file denial of a chat's agent, or null for anything else (terminals, other ops, noise). */
export function parseSeatbeltDenial(line: string): SeatbeltDenial | null {
  let event: unknown
  try {
    event = JSON.parse(line)
  } catch {
    return null
  }
  const message =
    typeof event === 'object' && event !== null && 'eventMessage' in event
      ? event.eventMessage
      : null
  if (typeof message !== 'string') {
    return null
  }
  const [text = '', tag = ''] = message.split('\n')
  const sessionId = sessionIdFromAgentSandboxTag(tag.trim())
  const match = DENIAL.exec(text.trim())
  if (!sessionId || !match) {
    return null
  }
  const [, process = '', operation = '', path = ''] = match
  return {
    sessionId,
    process,
    action: operation.startsWith('file-read') ? 'read' : 'write',
    path
  }
}

/** `/Users/ada/.zshrc` as `~/.zshrc`. */
export function homeRelativePath(path: string, home: string): string {
  return path === home || path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path
}

/** The chat line: "Sandbox blocked writing to `~/.zshrc` (zsh)". */
export function seatbeltDenialText(denial: SeatbeltDenial, home: string): string {
  const verb = denial.action === 'read' ? 'reading' : 'writing to'
  const path = homeRelativePath(denial.path, home).replaceAll('`', "'")
  return `Sandbox blocked ${verb} \`${path}\` (${denial.process})`
}

/** The chat a denial row belongs to, from the row's transcript id (an encoded journal key). */
export function sessionIdOfDenialRow(rowId: string | undefined): string | null {
  const identity = rowId ? parseAgentJournalItemKey(rowId) : null
  const clientId = identity && 'clientMessageId' in identity ? identity.clientMessageId : ''
  const match = new RegExp(`^${AGENT_SANDBOX_DENIAL_ID_PREFIX}:([A-Za-z0-9_-]{1,80}):`).exec(
    clientId
  )
  return match?.[1] ?? null
}
