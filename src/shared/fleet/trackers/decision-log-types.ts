// Forca fork: "Decided" memory notes for the Tasks Decisions log, each linked to the chat that saved
// it and that chat's task (fleet/plans/tasks-redesign.md, "Decisions" and data change 5).
import type { FleetTaskRef } from './tracker-types'

export type MemoryDecision = {
  /** The decision, without its "Decided:" word, date or source. */
  text: string
  /** ISO time it was saved, from the memory history; else the line's own date (YYYY-MM-DD). */
  at: string | null
  /** The chat that saved it; null for the person's own notes and for unmatched old ones. */
  sessionId: string | null
  chatTitle: string | null
  /** The task that chat is linked to, through the task's chats. */
  taskKey: string | null
  taskRef: FleetTaskRef | null
  /** Where Orca saw it come from, as the memory line says ("Claude Chat \"x\""). */
  source: string | null
}

const QUOTED_TITLE = /^[^"]*"(.+)"\s*$/

/** The chat title in a memory line's source, `Claude Chat "Title"`; null when it names none. */
export function chatTitleOfSource(source: string | null): string | null {
  return source ? (QUOTED_TITLE.exec(source)?.[1] ?? null) : null
}

const DECIDED = /^decided(?:\s*[(\uFF08][^()\uFF08\uFF09]{1,40}[)\uFF09])?\s*[:\uFF1A]\s*/i

/** The fact's text after its "Decided:" word; null for a line of another kind. */
export function decidedText(fact: string): string | null {
  const match = DECIDED.exec(fact.trim())
  return match ? fact.trim().slice(match[0].length).trim() || null : null
}
