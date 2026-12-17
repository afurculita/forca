// Import from files the person hands over: Claude's memory export and instruction files on this
// computer. Everything goes to the inbox as data; nothing is saved until the person keeps it.
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  type AgentMemoryFileCandidate,
  type AgentMemoryFileImportOutcome,
  claudeExportFacts,
  type FileImportFacts,
  type ImportedFile,
  instructionFileFacts
} from '../../shared/agent-memory/agent-memory-file-import'
import {
  pastedMemoryFacts,
  type PasteImportSource
} from '../../shared/agent-memory/agent-memory-paste-import'
import {
  agentMemoryRoot,
  type AgentMemoryScope,
  projectScope,
  youScope
} from './agent-memory-scopes'
import type { AgentMemoryImportKnown } from './agent-memory-other-import-run'
import type { AgentMemoryService } from './agent-memory-service'

type Inbox = Pick<AgentMemoryService, 'importToInbox'>

const MAX_FILE_BYTES = 512 * 1024
const MAX_ARCHIVE_ENTRIES = 500
const MAX_ARCHIVE_BYTES = 20 * 1024 * 1024
const INSTRUCTION_FILES = [
  'CLAUDE.md',
  'CLAUDE.local.md',
  '.claude/CLAUDE.md',
  'AGENTS.md',
  'GEMINI.md'
]

const shown = (path: string): string => {
  const home = homedir()
  return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path
}

async function readSmall(path: string): Promise<string | null> {
  const info = await stat(path).catch(() => null)
  if (!info?.isFile() || info.size > MAX_FILE_BYTES) {
    return null
  }
  return readFile(path, 'utf8').catch(() => null)
}

function places(known: Pick<AgentMemoryImportKnown, 'repos'>): {
  path: string
  scope: AgentMemoryScope
}[] {
  const root = agentMemoryRoot()
  const home = homedir()
  const you = youScope(root)
  const codex = process.env.CODEX_HOME || join(home, '.codex')
  const found = [
    { path: join(home, '.claude', 'CLAUDE.md'), scope: you },
    { path: join(codex, 'AGENTS.md'), scope: you },
    { path: join(home, '.gemini', 'GEMINI.md'), scope: you }
  ]
  for (const repo of known.repos) {
    const scope = projectScope(root, repo)
    found.push(...INSTRUCTION_FILES.map((name) => ({ path: join(repo.path, name), scope })))
  }
  return found
}

/** The instruction files that exist here, each with the shelf it would fill and how many lines it
 *  would queue. Only these paths can be imported. */
export async function findAgentMemoryFiles(
  known: Pick<AgentMemoryImportKnown, 'repos'>
): Promise<AgentMemoryFileCandidate[]> {
  const found: AgentMemoryFileCandidate[] = []
  const seen = new Set<string>()
  for (const place of places(known)) {
    const text = seen.has(place.path) ? null : await readSmall(place.path)
    seen.add(place.path)
    const lines = text === null ? 0 : instructionFileFacts(text).facts.length
    if (lines > 0) {
      found.push({
        path: place.path,
        shown: shown(place.path),
        scopeKey: place.scope.key,
        scopeLabel: place.scope.label,
        lines
      })
    }
  }
  return found
}

async function queue(
  memory: Inbox,
  scope: AgentMemoryScope,
  read: FileImportFacts,
  source: string,
  outcome: AgentMemoryFileImportOutcome
): Promise<void> {
  const result = await memory.importToInbox(
    read.facts.map((fact) => ({ scope, fact })),
    source
  )
  outcome.files += 1
  outcome.queued += result.queued
  outcome.skipped += result.skipped + read.dropped
}

/** Queues the picked files. A path not found by `findAgentMemoryFiles` is refused. */
export async function importAgentMemoryFiles(
  memory: Inbox,
  known: Pick<AgentMemoryImportKnown, 'repos'>,
  paths: readonly string[]
): Promise<AgentMemoryFileImportOutcome> {
  const outcome: AgentMemoryFileImportOutcome = { files: 0, queued: 0, skipped: 0 }
  const wanted = new Set(paths)
  const done = new Set<string>()
  for (const place of places(known)) {
    if (!wanted.has(place.path) || done.has(place.path)) {
      continue
    }
    done.add(place.path)
    const text = await readSmall(place.path)
    if (text !== null) {
      await queue(
        memory,
        place.scope,
        instructionFileFacts(text),
        `file ${shown(place.path)}`,
        outcome
      )
    }
  }
  const refused = paths.filter((path) => !done.has(path))
  if (refused.length > 0) {
    throw new Error(`Not a memory file Orca found: ${refused.map(shown).join(', ')}`)
  }
  return outcome
}

/** A Markdown file the person picked themselves, for You or one of their projects. */
export async function importAgentMemoryPickedFile(
  memory: Inbox,
  known: Pick<AgentMemoryImportKnown, 'repos'>,
  file: { name: string; text: string; scopeKey: string }
): Promise<AgentMemoryFileImportOutcome> {
  const root = agentMemoryRoot()
  const repo = known.repos.find((entry) => projectScope(root, entry).key === file.scopeKey)
  const scope = repo ? projectScope(root, repo) : youScope(root)
  const outcome: AgentMemoryFileImportOutcome = { files: 0, queued: 0, skipped: 0 }
  await queue(memory, scope, instructionFileFacts(file.text), `file ${file.name}`, outcome)
  return outcome
}

const wantedEntry = (name: string): boolean => {
  const lower = name.toLowerCase()
  const base = lower.split('/').at(-1) ?? ''
  return (
    !lower.startsWith('__macosx/') &&
    !base.startsWith('.') &&
    (/\.(md|markdown|txt)$/.test(lower) || base === 'memories.json')
  )
}

/** The text files in Claude's export, refusing an archive too big to unpack before it inflates. */
export async function readClaudeExport(name: string, data: Uint8Array): Promise<ImportedFile[]> {
  const decode = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)
  if (!name.toLowerCase().endsWith('.zip')) {
    return [{ path: name, text: decode(data) }]
  }
  const { unzipSync } = await import('fflate')
  let entries = 0
  let bytes = 0
  const files = unzipSync(data, {
    filter: (file) => {
      if (file.name.endsWith('/') || !wantedEntry(file.name)) {
        return false
      }
      entries += 1
      bytes += file.originalSize
      if (entries > MAX_ARCHIVE_ENTRIES || bytes > MAX_ARCHIVE_BYTES) {
        throw new Error('This export is too large to read')
      }
      return true
    }
  })
  return Object.entries(files).map(([path, content]) => ({ path, text: decode(content) }))
}

/** Claude's memory export (.zip, memories.json or one Markdown file) into the You inbox. */
export async function importClaudeExport(
  memory: Inbox,
  file: { name: string; data: Uint8Array }
): Promise<AgentMemoryFileImportOutcome> {
  const files = await readClaudeExport(file.name, file.data)
  const outcome: AgentMemoryFileImportOutcome = { files: 0, queued: 0, skipped: 0 }
  await queue(
    memory,
    youScope(agentMemoryRoot()),
    claudeExportFacts(files),
    'claude export',
    outcome
  )
  outcome.files = files.length
  return outcome
}

/** An answer pasted from another AI after it ran Orca's prompt, into the You inbox. */
export async function importPastedMemory(
  memory: Inbox,
  paste: { text: string; from: PasteImportSource }
): Promise<AgentMemoryFileImportOutcome> {
  const outcome: AgentMemoryFileImportOutcome = { files: 0, queued: 0, skipped: 0 }
  const read = pastedMemoryFacts(paste.text)
  if (read.facts.length === 0) {
    throw new Error('Found no lines to import. Paste the whole answer, with its code block.')
  }
  await queue(memory, youScope(agentMemoryRoot()), read, `paste ${paste.from}`, outcome)
  return outcome
}
