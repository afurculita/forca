import type { BotMemoryHistoryView } from '../bots/bot-memory-history'
import type { AgentMemoryInboxEntry } from './agent-memory-inbox'

/** One scope's whole MEMORY.md, as Settings → Memory shows it. */
export type AgentMemoryScopeView = { key: string; label: string; text: string }

/** `memory.overview`: every scope, You first, and the inbox. */
export type AgentMemoryOverview = {
  scopes: AgentMemoryScopeView[]
  inbox: AgentMemoryInboxEntry[]
}

/** `memory.history` rows: the bot history's shape, plus the scope each changed. */
export type AgentMemoryHistoryRowView = BotMemoryHistoryView & { scope: string }
