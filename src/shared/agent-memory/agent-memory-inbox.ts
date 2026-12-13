// inbox.md: facts that wait for the person's yes, one per line, each naming the scope it joins.
import { BOT_MEMORY_SOURCE_SEPARATOR, parseBotMemoryFacts } from '../bot-memory-lines'

export const AGENT_MEMORY_INBOX_SEED = [
  '# Memory inbox',
  '',
  'Facts waiting for a yes. Keep or drop them with `orca memory inbox keep|drop <n>`.',
  ''
].join('\n')

export type AgentMemoryInboxEntry = {
  /** 1-based, as `orca memory inbox` lists them. */
  number: number
  /** `you` or `project:<slug>`. */
  scopeKey: string
  date: string | null
  text: string
  source: string | null
}

const ENTRY = /^- \[(you|project:[a-z0-9][a-z0-9._-]*)\] (.+)$/

function entryOf(raw: string): Omit<AgentMemoryInboxEntry, 'number'> | null {
  const match = ENTRY.exec(raw.trim())
  const fact = match ? parseBotMemoryFacts(`- ${match[2]}`)[0] : undefined
  return match && fact
    ? { scopeKey: match[1], date: fact.date, text: fact.text, source: fact.source }
    : null
}

export function parseAgentMemoryInbox(inbox: string): AgentMemoryInboxEntry[] {
  const entries: AgentMemoryInboxEntry[] = []
  for (const raw of inbox.split(/\r?\n/)) {
    const entry = entryOf(raw)
    if (entry) {
      entries.push({ number: entries.length + 1, ...entry })
    }
  }
  return entries
}

export function formatAgentMemoryInboxEntry(entry: Omit<AgentMemoryInboxEntry, 'number'>): string {
  const date = entry.date ? `${entry.date} ` : ''
  const source = entry.source ? `${BOT_MEMORY_SOURCE_SEPARATOR}${entry.source}` : ''
  return `- [${entry.scopeKey}] ${date}${entry.text}${source}`
}

/** The inbox with `entry` added at the end, unless the same fact already waits for that scope. */
export function addAgentMemoryInboxEntry(
  inbox: string,
  entry: Omit<AgentMemoryInboxEntry, 'number'>
): string {
  const waiting = parseAgentMemoryInbox(inbox).some(
    (other) => other.scopeKey === entry.scopeKey && other.text === entry.text
  )
  if (waiting) {
    return inbox
  }
  const body = inbox.trimEnd()
  return `${body}${body === '' ? '' : '\n'}${formatAgentMemoryInboxEntry(entry)}\n`
}

/** The inbox without the entries numbered in `numbers`; other lines stay as they are. */
export function removeAgentMemoryInboxEntries(inbox: string, numbers: ReadonlySet<number>): string {
  let number = 0
  const kept = inbox.split(/\r?\n/).filter((raw) => {
    if (entryOf(raw) === null) {
      return true
    }
    number += 1
    return !numbers.has(number)
  })
  return kept.join('\n')
}
