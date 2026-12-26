// `orca memory import codex|gemini|remember|bots`: other memories into the inbox, never saved
// straight away. A project fact joins the repo whose checkout holds the folder it names.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, sep } from 'node:path'
import { botMemoryLineKind } from '../../shared/bot-memory-line-kinds'
import { parseBotMemoryFacts } from '../../shared/bot-memory-lines'
import type { Bot } from '../../shared/bots/core/bot-record-schemas'
import {
  addedMemoriesFacts,
  codexMemoryFacts,
  fittedImportText,
  type OtherAgentMemoryFact,
  rememberCoreFacts
} from '../../shared/agent-memory/other-agent-memory-import'
import type { Repo } from '../../shared/repository/repo-types'
import { getRepoIdFromWorktreeId, splitWorktreeId } from '../../shared/worktree/id'
import { botHomeFolder } from '../bots/workspaces/bot-home'
import { type ClaudeImportOutcome, importClaudeAutoMemory } from './agent-memory-claude-import-run'
import {
  agentMemoryRoot,
  type AgentMemoryScope,
  projectScope,
  youScope
} from './agent-memory-scopes'
import type { AgentMemoryService } from './agent-memory-service'

export type AgentMemoryImportOutcome = ClaudeImportOutcome

export type AgentMemoryImportKnown = {
  repos: readonly Repo[]
  worktreeIds: readonly string[]
  bots: readonly Bot[]
}

const read = (path: string): Promise<string | null> => readFile(path, 'utf8').catch(() => null)

/** Every checkout Orca knows (repo folders and worktrees), with the repo each belongs to. */
export function agentMemoryCheckouts(
  known: Pick<AgentMemoryImportKnown, 'repos' | 'worktreeIds'>
): { path: string; repo: Repo }[] {
  const found = known.repos.map((repo) => ({ path: repo.path, repo }))
  for (const id of known.worktreeIds) {
    const repo = known.repos.find((candidate) => candidate.id === getRepoIdFromWorktreeId(id))
    const path = splitWorktreeId(id)?.worktreePath
    if (repo && path) {
      found.push({ path, repo })
    }
  }
  return found
}

/** The repo whose checkout holds `folder`; the deepest checkout wins. */
export function repoForFolder(
  places: readonly { path: string; repo: Repo }[],
  folder: string
): Repo | null {
  const holds = (path: string): boolean => folder === path || folder.startsWith(`${path}${sep}`)
  const best = places
    .filter((place) => holds(place.path))
    .toSorted((a, b) => b.path.length - a.path.length)[0]
  return best?.repo ?? null
}

async function queue(
  memory: AgentMemoryService,
  known: AgentMemoryImportKnown,
  found: readonly OtherAgentMemoryFact[],
  source: string,
  outcome: AgentMemoryImportOutcome
): Promise<void> {
  const root = agentMemoryRoot()
  const places = agentMemoryCheckouts(known)
  const facts: { scope: AgentMemoryScope; fact: string }[] = []
  const unmatched = new Set<string>()
  for (const item of found) {
    const repo = item.scope === 'project' && item.cwd ? repoForFolder(places, item.cwd) : null
    if (item.scope === 'you') {
      facts.push({ scope: youScope(root), fact: item.fact })
    } else if (repo) {
      facts.push({ scope: projectScope(root, repo), fact: item.fact })
    } else {
      unmatched.add(item.cwd ?? '')
    }
  }
  const result = await memory.importToInbox(facts, source)
  outcome.queued += result.queued
  outcome.skipped += result.skipped
  outcome.unmatched += unmatched.size
}

async function importCodex(
  memory: AgentMemoryService,
  known: AgentMemoryImportKnown,
  outcome: AgentMemoryImportOutcome
): Promise<void> {
  const home = process.env.CODEX_HOME || join(homedir(), '.codex')
  const content = await read(join(home, 'memories', 'MEMORY.md'))
  if (content !== null) {
    outcome.folders += 1
    await queue(memory, known, codexMemoryFacts(content), 'Codex memory', outcome)
  }
}

async function importAddedMemories(
  memory: AgentMemoryService,
  known: AgentMemoryImportKnown,
  outcome: AgentMemoryImportOutcome
): Promise<void> {
  const files = [
    { path: join(homedir(), '.gemini', 'GEMINI.md'), source: 'Gemini memory' },
    { path: join(homedir(), '.qwen', 'QWEN.md'), source: 'Qwen memory' }
  ]
  for (const file of files) {
    const content = await read(file.path)
    if (content !== null) {
      outcome.folders += 1
      await queue(memory, known, addedMemoriesFacts(content), file.source, outcome)
    }
  }
}

async function importRemember(
  memory: AgentMemoryService,
  known: AgentMemoryImportKnown,
  outcome: AgentMemoryImportOutcome
): Promise<void> {
  const seen = new Set<string>()
  for (const place of agentMemoryCheckouts(known)) {
    const content = seen.has(place.path)
      ? null
      : await read(join(place.path, '.remember', 'core-memories.md'))
    seen.add(place.path)
    if (content !== null) {
      outcome.folders += 1
      await queue(memory, known, rememberCoreFacts(content, place.path), 'Remember notes', outcome)
    }
  }
}

/** Bots' rules, preferences, decisions and lessons speak for the person in every project. Their
 *  plain facts are mostly about the bot's own chats, so they stay with the bot. */
async function importBots(
  memory: AgentMemoryService,
  known: AgentMemoryImportKnown,
  outcome: AgentMemoryImportOutcome
): Promise<void> {
  for (const bot of known.bots) {
    const content = await read(join(botHomeFolder(bot), 'MEMORY.md'))
    if (content === null) {
      continue
    }
    outcome.folders += 1
    const found = parseBotMemoryFacts(content).flatMap((line) => {
      const kind = botMemoryLineKind(line.text).kind
      const text = kind && kind !== 'fact' ? fittedImportText(line.text) : null
      return text ? [{ scope: 'you' as const, cwd: null, fact: text }] : []
    })
    await queue(memory, known, found, `bot ${bot.name}`, outcome)
  }
}

export const OTHER_AGENT_MEMORY_IMPORTS = {
  codex: importCodex,
  gemini: importAddedMemories,
  remember: importRemember,
  bots: importBots
}

export const AGENT_MEMORY_IMPORT_SOURCES = [
  'claude',
  'codex',
  'gemini',
  'remember',
  'bots'
] as const
export type AgentMemoryImportSource = (typeof AGENT_MEMORY_IMPORT_SOURCES)[number]

/** One source, or every one (`all`) with their counts added up. `from` is Claude's folder. */
export async function importAgentMemory(
  memory: AgentMemoryService,
  known: AgentMemoryImportKnown,
  source: AgentMemoryImportSource | 'all',
  from?: string
): Promise<AgentMemoryImportOutcome> {
  if (source === 'claude') {
    return importClaudeAutoMemory(memory, known, from)
  }
  const outcome: AgentMemoryImportOutcome = { folders: 0, queued: 0, skipped: 0, unmatched: 0 }
  if (source !== 'all') {
    await OTHER_AGENT_MEMORY_IMPORTS[source](memory, known, outcome)
    return outcome
  }
  const claude = await importClaudeAutoMemory(memory, known, from)
  outcome.folders += claude.folders
  outcome.queued += claude.queued
  outcome.skipped += claude.skipped
  outcome.unmatched += claude.unmatched
  for (const run of Object.values(OTHER_AGENT_MEMORY_IMPORTS)) {
    await run(memory, known, outcome)
  }
  return outcome
}
