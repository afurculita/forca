// The shared memory's history: every change to a scope's MEMORY.md, and Undo of any of them.
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import {
  applyBotMemoryChange,
  type BotMemoryChange,
  botMemoryChange,
  isEmptyBotMemoryChange
} from '../../shared/bot-memory-lines'
import { AGENT_MEMORY_SEED } from '../../shared/agent-memory/agent-memory-facts'
import {
  type AgentMemoryHistoryRow,
  agentMemoryHistoryRowText,
  agentMemoryHistoryViews,
  agentMemoryUndoChange,
  parseAgentMemoryHistory
} from '../../shared/agent-memory/agent-memory-history-rows'
import type { AgentMemoryFiles } from './agent-memory-files'
import { type AgentMemoryScope, scopeOfKey } from './agent-memory-scopes'
import { repoMemoryFile } from './agent-memory-repo-memory'

/** Who made a change: Orca's name for them (null: the person) and the chat they wrote from. */
export type AgentMemoryAuthor = { source: string | null; sessionId: string | null }

/** A scope's MEMORY.md. Forca fork: a project's lives in its repo when the repo is here. */
export const agentMemoryFile = (scope: AgentMemoryScope): string =>
  repoMemoryFile(scope) ?? join(scope.folder, 'MEMORY.md')

/** Lines that stop being true go to the scope's archive.md with when and why they ended, so a
 *  search can still answer "what did we use before?". */
export async function archiveEndedLines(
  files: AgentMemoryFiles,
  scope: AgentMemoryScope,
  removed: BotMemoryChange['removed'],
  ended: string
): Promise<void> {
  const text = removed.map((entry) => `${entry.line.trim()} · ${ended}\n`).join('')
  if (text) {
    await files.append(join(scope.folder, 'archive.md'), text)
  }
}

export function createAgentMemoryHistory(deps: {
  files: AgentMemoryFiles
  root: () => string
  now: () => Date
}) {
  const path = (): string => join(deps.root(), 'history.jsonl')
  const rows = async (): Promise<AgentMemoryHistoryRow[]> =>
    parseAgentMemoryHistory((await deps.files.read(path())) ?? '')

  /** Appends one row; null when the change changed nothing. */
  const record = async (
    scope: AgentMemoryScope,
    author: AgentMemoryAuthor,
    change: BotMemoryChange,
    undoes?: string,
    /** Forca fork: the topic the change's fact started. */
    newTopic?: { id: string; name: string } | null
  ): Promise<string | null> => {
    if (isEmptyBotMemoryChange(change)) {
      return null
    }
    const row: AgentMemoryHistoryRow = {
      id: randomUUID(),
      at: deps.now().toISOString(),
      scope: scope.key,
      by: author.source,
      ...(author.sessionId ? { sessionId: author.sessionId } : {}),
      change,
      ...(undoes ? { undoes } : {}),
      ...(newTopic ? { newTopic } : {})
    }
    await deps.files.append(path(), agentMemoryHistoryRowText(row))
    return row.id
  }

  return {
    record,
    list: async (limit = 200) => agentMemoryHistoryViews(await rows(), limit),
    /** Puts back what row `id` changed; `nothing` when nothing is left to undo. */
    undo: async (
      id: string
    ): Promise<{ status: 'done'; row: AgentMemoryHistoryRow } | { status: 'nothing' }> => {
      const found = agentMemoryUndoChange(await rows(), id)
      const scope = found ? scopeOfKey(deps.root(), found.row.scope) : null
      if (!found || !scope) {
        return { status: 'nothing' }
      }
      const made = await deps.files.update(agentMemoryFile(scope), AGENT_MEMORY_SEED, (before) => {
        const after = applyBotMemoryChange(before, found.change)
        return { text: after, result: botMemoryChange(before, after) }
      })
      const undoId = await record(scope, { source: null, sessionId: null }, made, id)
      return undoId ? { status: 'done', row: found.row } : { status: 'nothing' }
    }
  }
}

export type AgentMemoryHistory = ReturnType<typeof createAgentMemoryHistory>
