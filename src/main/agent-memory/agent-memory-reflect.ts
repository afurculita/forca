// The nightly reflect: what the day's conversations taught, saved to the shared memory. Chats are
// grouped by the repo they ran in; each group gets one tool-free run that sees You, that repo's
// memory and its chats. Lessons and facts are saved (with Undo); rules, preferences and
// decisions wait in the inbox; merges and retires pass the bot tidy-up's checks (owner rules stay,
// at most a quarter of the lines leave) and the lines that leave go to archive.md.
import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isEmptyBotMemoryChange } from '../../shared/bot-memory-lines'
import {
  mentionedRepoPaths,
  parseReflectReply,
  REFLECT_LIMITS,
  type ReflectMemoryText,
  type ReflectOp,
  reflectPrompt
} from '../../shared/agent-memory/agent-memory-reflect-prompt'
import type { Repo } from '../../shared/repository/repo-types'
import { checkTidyUpOps, memorySnapshot, memorySnapshotText } from '../bots/soul-memory/bot-memory-ops'
import { agentMemoryFile } from './agent-memory-history'
import { agentMemoryCheckouts, repoForFolder } from './agent-memory-other-import-run'
import { type ReflectChat, recentReflectChats } from './agent-memory-reflect-chats'
import { type ReflectGenerate, reflectFolder } from './agent-memory-reflect-generate'
import {
  agentMemoryRoot,
  type AgentMemoryScope,
  projectScope,
  youScope
} from './agent-memory-scopes'
import type { AgentMemoryService } from './agent-memory-service'

export const REFLECT_SOURCE = 'nightly review'

/** Repos reviewed per run, the most recently active first; the rest wait for the next run. */
const REFLECT_MAX_GROUPS = 6

export type ReflectOutcome = {
  at: string
  chats: number
  /** Lessons and facts saved. */
  learned: number
  /** Rules, preferences and decisions waiting for the person. */
  inbox: number
  /** Lines merged or retired. */
  tidied: number
  /** Lines naming a file that no longer exists. */
  stale: number
  failed: string[]
}

type Group = { repo: Repo | null; chats: ReflectChat[] }

function groupChats(
  chats: readonly ReflectChat[],
  known: { repos: readonly Repo[]; worktreeIds: readonly string[] }
): Group[] {
  const places = agentMemoryCheckouts(known)
  const groups = new Map<string, Group>()
  for (const chat of chats) {
    const repo = chat.cwd ? repoForFolder(places, chat.cwd) : null
    const group = groups.get(repo?.id ?? '') ?? { repo, chats: [] }
    if (group.chats.length < REFLECT_LIMITS.chats) {
      group.chats.push(chat)
    }
    groups.set(repo?.id ?? '', group)
  }
  return [...groups.values()].slice(0, REFLECT_MAX_GROUPS)
}

const exists = (path: string): Promise<boolean> =>
  access(path).then(
    () => true,
    () => false
  )

async function memoryText(scope: AgentMemoryScope): Promise<string> {
  return readFile(agentMemoryFile(scope), 'utf8').catch(() => '')
}

async function staleLines(text: string, repo: Repo): Promise<ReflectMemoryText['stale']> {
  const stale: { ref: string; path: string }[] = []
  for (const line of memorySnapshot(text)) {
    for (const path of mentionedRepoPaths(line.fact.text)) {
      if (!(await exists(join(repo.path, path)))) {
        stale.push({ ref: line.ref, path })
        break
      }
    }
  }
  return stale
}

/** The op as the bot tidy-up checker reads it: no scope, no adds. */
function tidyOp(op: ReflectOp): unknown {
  if (op.op === 'merge') {
    return { op: 'merge', lines: op.lines, keep: op.keep }
  }
  return op.op === 'retire' ? { op: 'retire', line: op.line, reason: op.reason } : null
}

async function reflectGroup(
  memory: AgentMemoryService,
  generate: ReflectGenerate,
  group: Group,
  outcome: ReflectOutcome
): Promise<void> {
  const root = agentMemoryRoot()
  const scopes = {
    you: youScope(root),
    project: group.repo ? projectScope(root, group.repo) : null
  }
  const texts = {
    you: await memoryText(scopes.you),
    project: scopes.project ? await memoryText(scopes.project) : ''
  }
  const memories: ReflectMemoryText[] = [
    {
      scope: 'you',
      label: 'You',
      snapshot: memorySnapshotText(memorySnapshot(texts.you)),
      stale: []
    }
  ]
  if (scopes.project && group.repo) {
    const stale = await staleLines(texts.project, group.repo)
    outcome.stale += stale.length
    memories.push({
      scope: 'project',
      label: scopes.project.label,
      snapshot: memorySnapshotText(memorySnapshot(texts.project)),
      stale
    })
  }
  const label = group.repo?.displayName ?? 'chats outside a repo'
  const reply = await generate(reflectPrompt({ memories, chats: group.chats }))
  if (!reply.ok) {
    outcome.failed.push(`${label}: ${reply.error}`)
    return
  }
  const parsed = parseReflectReply(reply.text)
  if (!parsed) {
    outcome.failed.push(`${label}: the reply held no list of changes`)
    return
  }
  const author = { source: REFLECT_SOURCE, sessionId: null }
  for (const key of ['you', 'project'] as const) {
    const scope = scopes[key]
    const ops = parsed.ops
      .filter((op) => op.scope === key)
      .map(tidyOp)
      .filter(Boolean)
    if (!scope || ops.length === 0) {
      continue
    }
    const { plan } = checkTidyUpOps(texts[key], ops)
    if (!isEmptyBotMemoryChange(plan.change)) {
      const made = await memory.tidy(scope, plan.change, author)
      outcome.tidied += made.change.removed.length
    }
  }
  const adds = parsed.ops.filter((op) => op.op === 'add').slice(0, REFLECT_LIMITS.adds)
  for (const op of adds) {
    const scope = scopes[op.scope]
    const result = scope
      ? await memory.add({
          scope,
          text: op.text,
          kind: op.kind,
          caller: { ...author, personTyped: false }
        })
      : null
    outcome.learned += result?.status === 'saved' ? 1 : 0
    outcome.inbox += result?.status === 'inbox' ? 1 : 0
  }
}

/** One reflect over the chats since `since`. Never throws: a failed group is named in `failed`. */
export async function reflectAgentMemory(input: {
  memory: AgentMemoryService
  generate: ReflectGenerate
  known: { repos: readonly Repo[]; worktreeIds: readonly string[] }
  since: Date
  now: () => Date
}): Promise<ReflectOutcome> {
  const outcome: ReflectOutcome = {
    at: input.now().toISOString(),
    chats: 0,
    learned: 0,
    inbox: 0,
    tidied: 0,
    stale: 0,
    failed: []
  }
  let chats: ReflectChat[]
  try {
    chats = await recentReflectChats({
      since: input.since,
      skipFolder: reflectFolder(),
      max: REFLECT_LIMITS.chats * REFLECT_MAX_GROUPS
    })
  } catch (error) {
    outcome.failed.push(`reading chats: ${error instanceof Error ? error.message : String(error)}`)
    return outcome
  }
  outcome.chats = chats.length
  for (const group of groupChats(chats, input.known)) {
    try {
      await reflectGroup(input.memory, input.generate, group, outcome)
    } catch (error) {
      const label = group.repo?.displayName ?? 'chats outside a repo'
      outcome.failed.push(`${label}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return outcome
}
