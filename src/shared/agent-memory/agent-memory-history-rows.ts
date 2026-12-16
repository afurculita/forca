// The shared memory's history.jsonl: one row per change to a scope's MEMORY.md, newest last. Rows
// hold the whole lines a change added and removed, so Undo can put them back where they were.
import * as z from 'zod'
import { type BotMemoryChange, botMemoryLineKey, isEmptyBotMemoryChange } from '../bot-memory-lines'
import type { AgentMemoryHistoryRowView } from './agent-memory-overview-types'
import { redactSecretLike } from '../crash-reporting/crash-report-redaction'
import { lazyZodSchema } from '../schema/lazy-zod-schema'

const LineSchema = lazyZodSchema(() => z.object({ line: z.string(), after: z.string().nullable() }))

const RowSchema = lazyZodSchema(() =>
  z.object({
    id: z.string(),
    at: z.string(),
    scope: z.string(),
    /** Who changed it, as Orca knows them; null for the person. */
    by: z.string().nullable(),
    /** The chat that changed it, when one did. */
    sessionId: z.string().optional(),
    change: z.object({ added: z.array(LineSchema), removed: z.array(LineSchema) }),
    /** The row this one undid. */
    undoes: z.string().optional(),
    /** Forca fork: the topic this change started, when its fact was the first in a new one. */
    newTopic: z.object({ id: z.string(), name: z.string() }).optional()
  })
)

export type AgentMemoryHistoryRow = z.infer<typeof RowSchema>

/** One row as written, lines with secret-looking values redacted. */
export function agentMemoryHistoryRowText(row: AgentMemoryHistoryRow): string {
  const clean = (lines: BotMemoryChange['added']) =>
    lines.map(({ line, after }) => ({
      line: redactSecretLike(line),
      after: after === null ? null : redactSecretLike(after)
    }))
  const change = { added: clean(row.change.added), removed: clean(row.change.removed) }
  return `${JSON.stringify({ ...row, change })}\n`
}

/** Every readable row, oldest first; lines from older builds or torn writes are skipped. */
export function parseAgentMemoryHistory(text: string): AgentMemoryHistoryRow[] {
  return text.split('\n').flatMap((raw) => {
    if (raw.trim() === '') {
      return []
    }
    try {
      const parsed = RowSchema.safeParse(JSON.parse(raw))
      return parsed.success ? [parsed.data] : []
    } catch {
      return []
    }
  })
}

const redacted = (change: BotMemoryChange): boolean =>
  [...change.added, ...change.removed].some(({ line }) => /\[redacted[^\]]*\]/i.test(line))

/** What undoing row `id` changes: its lines back as they were, leaving out any fact a later row
 *  touched. Null when the row is missing, already undone, held a secret, or left nothing to undo. */
export function agentMemoryUndoChange(
  rows: readonly AgentMemoryHistoryRow[],
  id: string
): { row: AgentMemoryHistoryRow; change: BotMemoryChange } | null {
  const index = rows.findIndex((row) => row.id === id)
  const row = rows[index]
  if (!row || redacted(row.change) || rows.some((r) => r.undoes === id)) {
    return null
  }
  const later = new Set(
    rows
      .slice(index + 1)
      .flatMap((other) =>
        other.scope === row.scope ? [...other.change.added, ...other.change.removed] : []
      )
      .map(botMemoryLineKey)
  )
  const untouched = (lines: BotMemoryChange['added']) =>
    lines.filter((line) => !later.has(botMemoryLineKey(line)))
  const change = { added: untouched(row.change.removed), removed: untouched(row.change.added) }
  return isEmptyBotMemoryChange(change) ? null : { row, change }
}

/** Rows as Settings shows them, newest first, in the bot history's shape. */
export function agentMemoryHistoryViews(
  rows: readonly AgentMemoryHistoryRow[],
  limit: number
): AgentMemoryHistoryRowView[] {
  return rows
    .slice(-limit)
    .toReversed()
    .map((row) => ({
      id: row.id,
      at: Date.parse(row.at),
      scope: row.scope,
      by: row.undoes ? { kind: 'undo' as const, of: row.undoes } : { kind: 'owner' as const },
      ...(row.by !== null && !row.undoes ? { author: row.by } : {}),
      change: row.change,
      ...(row.newTopic ? { newTopic: row.newTopic } : {}),
      // As bot history does: only a secret stops Undo; an Undo with nothing left says so.
      undoable: !redacted(row.change),
      chat: null
    }))
}
