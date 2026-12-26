import type { BotMemoryHistoryView } from '../bots/soul-memory/bot-memory-history'
import type { AgentMemoryInboxEntry } from './agent-memory-inbox'
import type { AgentMemoryKnowledgeNote } from './agent-memory-knowledge'
import type { AgentMemoryTopic } from './agent-memory-topics'

/** One scope's whole MEMORY.md, as Settings → Memory shows it. */
export type AgentMemoryScopeView = {
  key: string
  label: string
  text: string
  /** Forca fork: where a project's MEMORY.md is in its repo (docs/knowledge/MEMORY.md); none when
   *  it is kept in ~/.orca/memory because the repo is not on this machine. */
  repoFile?: string | null
}

/** `memory.overview`: every scope, You first, and the inbox. */
export type AgentMemoryOverview = {
  scopes: AgentMemoryScopeView[]
  inbox: AgentMemoryInboxEntry[]
  /** The last nightly reflect: when, its one line ("Orca learned 4 things…"), and what failed. */
  reflect: { at: string; summary: string; failed: string[] } | null
  sync: AgentMemorySyncStatus
  /** Forca fork: the You topics, starter set first. */
  topics: AgentMemoryTopic[]
  /** Forca fork: whether health, money and family facts are kept (on this machine only). */
  private: { keep: boolean }
  /** Forca fork: the project of the workspace the page was opened for; null for none. */
  current?: string | null
  /** Forca fork: the general knowledge base's notes, newest first. */
  knowledge?: AgentMemoryKnowledgeNote[]
}

/** The git sync between the person's machines; `remote` never shows a token. */
export type AgentMemorySyncStatus = {
  remote: string | null
  lastSyncAt: string | null
  lastError: string | null
  /** The machine that runs the nightly review; null means this one, as no other is named. */
  reflectHost: string | null
  reflectsHere: boolean
  thisMachine: string
}

/** `memory.history` rows: the bot history's shape, plus the scope each changed. */
export type AgentMemoryHistoryRowView = BotMemoryHistoryView & {
  scope: string
  /** Forca fork: the topic this change started. */
  newTopic?: { id: string; name: string }
}
