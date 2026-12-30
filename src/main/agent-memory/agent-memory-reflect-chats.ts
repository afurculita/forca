// The conversations the nightly reflect reads: every Claude, Codex and Gemini session on this
// computer updated since the last run (terminals and native chats alike), found through Agent
// Session History and read straight from their files.
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { sep } from 'node:path'
import { createInterface } from 'node:readline'
import {
  claudeRecordSaid,
  codexRecordSaid,
  geminiSessionSaid,
  type ReflectSaid
} from '../../shared/agent-memory/agent-memory-transcript-lines'
import { REFLECT_LIMITS } from '../../shared/agent-memory/agent-memory-reflect-prompt'
import type { AiVaultSession } from '../../shared/ai-vault/contracts/ai-vault-types'
import { listAiVaultSessions } from '../ai-vault/listing/cached-session-list'

export type ReflectChat = {
  agent: string
  title: string
  cwd: string | null
  updatedAt: string
  said: ReflectSaid[]
}

const READERS = {
  claude: claudeRecordSaid,
  codex: codexRecordSaid
} as const

const LABELS: Record<string, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini' }

// Session files past this size are skipped: a day's chat is far smaller, and reading one costs
// the whole file for a few thousand characters of its tail.
const MAX_FILE_BYTES = 64 * 1024 * 1024

/** The newest lines, kept to about twice what the prompt can use, so long files stay cheap. */
function keepTail(said: ReflectSaid[], next: ReflectSaid): void {
  said.push(next)
  let chars = said.reduce((sum, line) => sum + line.text.length, 0)
  while (said.length > 1 && chars > REFLECT_LIMITS.chatChars * 2) {
    chars -= said.shift()?.text.length ?? 0
  }
}

async function readJsonl(path: string, read: (record: unknown) => ReflectSaid | null) {
  const said: ReflectSaid[] = []
  const lines = createInterface({ input: createReadStream(path, 'utf8'), crlfDelay: Infinity })
  for await (const line of lines) {
    let record: unknown
    try {
      record = JSON.parse(line)
    } catch {
      continue
    }
    const found = read(record)
    if (found) {
      keepTail(said, found)
    }
  }
  return said
}

async function readSaid(session: AiVaultSession): Promise<ReflectSaid[]> {
  const size = (await stat(session.filePath).catch(() => null))?.size ?? 0
  if (size === 0 || size > MAX_FILE_BYTES) {
    return []
  }
  if (session.agent === 'gemini') {
    const text = await readFile(session.filePath, 'utf8').catch(() => '')
    try {
      return geminiSessionSaid(JSON.parse(text)).slice(-40)
    } catch {
      return []
    }
  }
  const read =
    session.agent === 'claude' ? READERS.claude : session.agent === 'codex' ? READERS.codex : null
  return read ? readJsonl(session.filePath, read).catch(() => []) : []
}

const insideFolder = (path: string | null, folder: string): boolean =>
  path !== null && (path === folder || path.startsWith(`${folder}${sep}`))

/** Sessions updated since `since`, newest first, with what the person and the agent said. Chats
 *  where the person said nothing are left out; so is Orca's own reflect folder. */
export async function recentReflectChats(input: {
  since: Date
  skipFolder: string
  max: number
}): Promise<ReflectChat[]> {
  const listed = await listAiVaultSessions({ limit: 400 })
  const recent = listed.sessions
    .filter(
      (session) =>
        session.agent in LABELS &&
        session.subagent === null &&
        session.updatedAt !== null &&
        Date.parse(session.updatedAt) >= input.since.getTime() &&
        !insideFolder(session.cwd, input.skipFolder)
    )
    .toSorted((a, b) => Date.parse(b.updatedAt ?? '') - Date.parse(a.updatedAt ?? ''))
    .slice(0, input.max)
  const chats: ReflectChat[] = []
  for (const session of recent) {
    const said = await readSaid(session)
    if (said.some((line) => line.by === 'person')) {
      chats.push({
        agent: LABELS[session.agent],
        title: session.title,
        cwd: session.cwd,
        updatedAt: session.updatedAt ?? '',
        said
      })
    }
  }
  return chats
}
