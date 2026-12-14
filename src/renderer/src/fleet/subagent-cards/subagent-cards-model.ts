// Forca fork: which subagents get a card above the message box, and the words on it.
import type { NativeChatSubagentEntry } from '../../../../shared/native-chat/native-chat-types'

/** A subagent that ended keeps its card this long, so its result is seen. */
export const SUBAGENT_CARD_RECENT_MS = 15 * 60_000

export function subagentCardsShown(
  entries: Iterable<NativeChatSubagentEntry>,
  dismissed: ReadonlySet<string>,
  now: number
): NativeChatSubagentEntry[] {
  const shown: NativeChatSubagentEntry[] = []
  for (const entry of entries) {
    if (dismissed.has(entry.id)) {
      continue
    }
    const live = entry.state === 'working' || entry.state === 'idle'
    const recent = entry.settledAt !== undefined && now - entry.settledAt < SUBAGENT_CARD_RECENT_MS
    if (live || recent) {
      shown.push(entry)
    }
  }
  // Running ones first, then the newest.
  return shown.sort(
    (a, b) =>
      Number(b.state === 'working') - Number(a.state === 'working') ||
      (b.startedAt ?? 0) - (a.startedAt ?? 0)
  )
}

/** "45s", "17m", "1h 5m". */
export function subagentCardElapsed(entry: NativeChatSubagentEntry, now: number): string | null {
  if (entry.startedAt === undefined) {
    return null
  }
  const end = entry.state === 'working' || entry.settledAt === undefined ? now : entry.settledAt
  const seconds = Math.max(
    0,
    Math.round((end - entry.startedAt + (entry.earlierRunsMs ?? 0)) / 1000)
  )
  if (seconds < 60) {
    return `${seconds}s`
  }
  const minutes = Math.floor(seconds / 60)
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/** "12.3k tokens". */
export function subagentCardTokens(tokens: number | undefined): string | null {
  if (!tokens) {
    return null
  }
  return tokens < 1000 ? `${tokens} tokens` : `${(tokens / 1000).toFixed(1)}k tokens`
}
