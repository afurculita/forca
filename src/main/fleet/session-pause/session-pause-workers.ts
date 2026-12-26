// Forca fork: the Orca workers a chat started, followed down nested dispatches, for pausing them
// with it (fleet/plans/pause-session.md, Workers). Worker chats come back as session ids; workers
// in terminals, and the terminals bound to them, as local PTY root pids.
import { getRegisteredPtyPid } from '../../memory/pty-registry'
import { canonicalOrcaSessionId } from '../../runtime/orchestration/addressing/session-lineage/canonical-orca-session-id'
import { isOrcaSessionId } from '../../../shared/agent-session/identity/orca-session-address'
import { liveLineageSession } from '../../runtime/orchestration/mailbox/questions/question-party-facts'

export type ChatWorkers = { sessions: string[]; terminalPids: number[] }

type Statement = { all: (...params: string[]) => unknown[] }
export type ChatWorkersRuntime = {
  getExistingOrchestrationDb: () => { db: { prepare: (sql: string) => Statement } } | null
  getTerminalPtyIdForHandle: (handle: string) => string | null
}

type DispatchRow = { id: string; handle: string | null; session: string | null }

const MAX_DEPTH = 6
const LIVE = `status IN ('pending', 'dispatched')`
const COLUMNS = 'id, assignee_handle AS handle, assignee_orca_session_id AS session'

function rows(statement: Statement, ...params: string[]): DispatchRow[] {
  return statement.all(...params).filter((row): row is DispatchRow => {
    const value = row as Partial<DispatchRow> | null
    return typeof value?.id === 'string'
  })
}

function strings(statement: Statement, key: string, param: string): string[] {
  return statement.all(param).flatMap((row) => {
    const value = (row as Record<string, unknown> | null)?.[key]
    return typeof value === 'string' ? [value] : []
  })
}

export function findChatWorkers(runtime: ChatWorkersRuntime, sessionId: string): ChatWorkers {
  const db = runtime.getExistingOrchestrationDb()?.db
  if (!db) {
    return { sessions: [], terminalPids: [] }
  }
  const select = (where: string): Statement =>
    db.prepare(`SELECT ${COLUMNS} FROM dispatch_contexts WHERE ${LIVE} AND ${where}`)
  const bySession = select('creator_orca_session_id = ?')
  const byHandle = select('creator_handle = ?')
  const byDispatch = select('creator_dispatch_id = ?')
  const bound = db.prepare(
    'SELECT terminal_handle FROM worker_bound_terminals WHERE dispatch_id = ?'
  )

  const seen = new Set<string>()
  const sessions = new Set<string>()
  const handles = new Set<string>()
  const roots = new Set([sessionId])
  if (isOrcaSessionId(sessionId)) {
    roots.add(canonicalOrcaSessionId(sessionId))
  }
  let frontier = [...roots].flatMap((root) => rows(bySession, root))
  for (let depth = 0; depth < MAX_DEPTH && frontier.length > 0; depth++) {
    const next: DispatchRow[] = []
    for (const row of frontier) {
      if (seen.has(row.id)) {
        continue
      }
      seen.add(row.id)
      next.push(...rows(byDispatch, row.id))
      if (row.session) {
        sessions.add(liveLineageSession(row.session))
        next.push(...rows(bySession, row.session))
      } else if (row.handle) {
        handles.add(row.handle)
        next.push(...rows(byHandle, row.handle))
      }
      for (const handle of strings(bound, 'terminal_handle', row.id)) {
        handles.add(handle)
      }
    }
    frontier = next
  }
  sessions.delete(sessionId)
  const terminalPids = [...handles].flatMap((handle) => {
    const ptyId = runtime.getTerminalPtyIdForHandle(handle)
    const pid = ptyId ? getRegisteredPtyPid(ptyId) : null
    return pid ? [pid] : []
  })
  return { sessions: [...sessions], terminalPids: [...new Set(terminalPids)] }
}
