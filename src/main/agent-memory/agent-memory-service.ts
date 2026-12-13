// The shared agent memory's one writer. Agents ask through `orca memory`; this checks each fact,
// tags who saved it, sends lines that speak for the person to the inbox unless they typed them,
// and records every change in history.jsonl.
import { join } from 'node:path'
import type { BotMemoryKind } from '../../shared/bot-memory-line-kinds'
import {
  addBotMemoryFact,
  applyBotMemoryChange,
  type BotMemoryChange,
  type BotMemoryFact,
  botMemoryChange,
  botMemoryDate,
  forgetBotMemoryFact,
  loadedBotMemoryLines,
  tagBotMemoryChanges
} from '../../shared/bot-memory-lines'
import {
  AGENT_MEMORY_LOADED_LINE_CAP,
  AGENT_MEMORY_SEED,
  type AgentMemoryFactRefusal,
  composeAgentMemoryFact,
  matchAgentMemoryFacts,
  refuseAgentMemoryFact,
  searchAgentMemoryText,
  speaksForPerson
} from '../../shared/agent-memory/agent-memory-facts'
import {
  AGENT_MEMORY_INBOX_SEED,
  addAgentMemoryInboxEntry,
  parseAgentMemoryInbox,
  removeAgentMemoryInboxEntries
} from '../../shared/agent-memory/agent-memory-inbox'
import { inboxRemovalLog } from '../../shared/agent-memory/agent-memory-sync-merge'
import type { AgentMemoryFiles } from './agent-memory-files'
import {
  type AgentMemoryAuthor,
  agentMemoryFile as memoryPath,
  archiveEndedLines,
  createAgentMemoryHistory
} from './agent-memory-history'
import { type AgentMemoryScope, scopeOfKey } from './agent-memory-scopes'

export type AgentMemoryCaller = AgentMemoryAuthor & {
  /** The turn this came from was opened by the person's own typed words. */
  personTyped: boolean
}

export type AgentMemoryAddResult =
  | {
      status: 'saved'
      scope: string
      line: string
      /** The history row, and the lines it added and removed: what the chat's note shows. */
      historyId: string | null
      change: BotMemoryChange
    }
  | { status: 'inbox'; scope: string; line: string }
  | ({ status: 'refused' } & AgentMemoryFactRefusal)

export type AgentMemoryMatchResult =
  | { status: 'none' }
  | { status: 'ambiguous'; lines: string[] }
  | {
      status: 'done'
      scope: string
      line: string
      result?: AgentMemoryAddResult
      historyId?: string | null
      change?: BotMemoryChange
    }

export type AgentMemoryShown = {
  scope: string
  label: string
  path: string
  lines: string[]
  omitted: number
}

export type AgentMemorySearchHit = { scope: string; file: string; line: string }

export function createAgentMemoryService(deps: {
  files: AgentMemoryFiles
  root: () => string
  now?: () => Date
}) {
  const { files } = deps
  const now = deps.now ?? (() => new Date())
  const inboxPath = (): string => join(deps.root(), 'inbox.md')
  const history = createAgentMemoryHistory({ files, root: deps.root, now })

  const archive = (scope: AgentMemoryScope, removed: BotMemoryChange['removed'], why: string) =>
    archiveEndedLines(files, scope, removed, `until ${botMemoryDate(now())} (${why})`)

  const toInbox = async (
    scope: AgentMemoryScope,
    fact: string,
    caller: AgentMemoryCaller
  ): Promise<AgentMemoryAddResult> => {
    const refusal = refuseAgentMemoryFact((await files.read(memoryPath(scope))) ?? '', fact)
    if (refusal) {
      return { status: 'refused', ...refusal }
    }
    const entry = {
      scopeKey: scope.key,
      date: botMemoryDate(now()),
      text: fact,
      source: caller.source
    }
    const added = await files.update(inboxPath(), AGENT_MEMORY_INBOX_SEED, (text) => {
      const next = addAgentMemoryInboxEntry(text, entry)
      return { text: next, result: next !== text }
    })
    return added
      ? { status: 'inbox', scope: scope.key, line: fact }
      : { status: 'refused', reason: 'duplicate', line: fact }
  }

  // Saves `fact` (after dropping `replacing`, when given) unless a check refuses it.
  const save = async (
    scope: AgentMemoryScope,
    fact: string,
    author: AgentMemoryAuthor,
    replacing?: BotMemoryFact,
    date = botMemoryDate(now())
  ): Promise<AgentMemoryAddResult> => {
    type Made =
      | ({ status: 'refused' } & AgentMemoryFactRefusal)
      | { status: 'saved'; change: BotMemoryChange }
    const made = await files.update<Made>(memoryPath(scope), AGENT_MEMORY_SEED, (before) => {
      const base = replacing ? forgetBotMemoryFact(before, replacing) : before
      const refusal = refuseAgentMemoryFact(base, fact)
      if (refusal) {
        return { text: before, result: { status: 'refused', ...refusal } }
      }
      const after = tagBotMemoryChanges(base, addBotMemoryFact(base, fact, date), author.source)
      return { text: after, result: { status: 'saved', change: botMemoryChange(before, after) } }
    })
    if (made.status === 'refused') {
      return made
    }
    const historyId = await history.record(scope, author, made.change)
    if (replacing) {
      await archive(scope, made.change.removed, `replaced by: ${fact}`)
    }
    return { status: 'saved', scope: scope.key, line: fact, historyId, change: made.change }
  }

  const findOne = async (
    scopes: readonly AgentMemoryScope[],
    words: string
  ): Promise<
    | { status: 'none' }
    | { status: 'ambiguous'; lines: string[] }
    | { status: 'one'; scope: AgentMemoryScope; fact: BotMemoryFact }
  > => {
    const found: { scope: AgentMemoryScope; fact: BotMemoryFact }[] = []
    for (const scope of scopes) {
      const text = (await files.read(memoryPath(scope))) ?? ''
      found.push(...matchAgentMemoryFacts(text, words).map((fact) => ({ scope, fact })))
    }
    // A fact named in full is the one meant, even when a longer fact holds its words too.
    const exact = found.filter(({ fact }) => fact.text.toLowerCase() === words.trim().toLowerCase())
    if (exact.length === 1) {
      return { status: 'one', ...exact[0] }
    }
    if (found.length === 0) {
      return { status: 'none' }
    }
    return found.length > 1
      ? { status: 'ambiguous', lines: found.map(({ fact }) => fact.text) }
      : { status: 'one', ...found[0] }
  }

  return {
    add: async (input: {
      scope: AgentMemoryScope
      text: string
      kind: BotMemoryKind | null
      caller: AgentMemoryCaller
    }): Promise<AgentMemoryAddResult> => {
      const fact = composeAgentMemoryFact(input.text, input.kind)
      return speaksForPerson(fact) && !input.caller.personTyped
        ? toInbox(input.scope, fact, input.caller)
        : save(input.scope, fact, input.caller)
    },

    forget: async (input: {
      scopes: readonly AgentMemoryScope[]
      words: string
      caller: AgentMemoryCaller
    }): Promise<AgentMemoryMatchResult> => {
      const found = await findOne(input.scopes, input.words)
      if (found.status !== 'one') {
        return found
      }
      const { scope, fact } = found
      const change = await files.update(memoryPath(scope), AGENT_MEMORY_SEED, (before) => {
        const after = forgetBotMemoryFact(before, fact)
        return { text: after, result: botMemoryChange(before, after) }
      })
      const historyId = await history.record(scope, input.caller, change)
      await archive(scope, change.removed, 'forgotten')
      return { status: 'done', scope: scope.key, line: fact.text, historyId, change }
    },

    replace: async (input: {
      scopes: readonly AgentMemoryScope[]
      words: string
      text: string
      kind: BotMemoryKind | null
      caller: AgentMemoryCaller
    }): Promise<AgentMemoryMatchResult> => {
      const found = await findOne(input.scopes, input.words)
      if (found.status !== 'one') {
        return found
      }
      const { scope, fact } = found
      const next = composeAgentMemoryFact(input.text, input.kind)
      // Changing what the person said waits for their yes, like saving it would.
      const ownerLine = speaksForPerson(next) || speaksForPerson(fact.text)
      const result =
        ownerLine && !input.caller.personTyped
          ? await toInbox(scope, next, input.caller)
          : await save(scope, next, input.caller, fact)
      return { status: 'done', scope: scope.key, line: fact.text, result }
    },

    show: async (scopes: readonly AgentMemoryScope[]): Promise<AgentMemoryShown[]> =>
      Promise.all(
        scopes.map(async (scope) => {
          const text = (await files.read(memoryPath(scope))) ?? ''
          // An absent file reads as one blank line otherwise.
          const { lines, omitted } =
            text.trim() === ''
              ? { lines: [], omitted: 0 }
              : loadedBotMemoryLines(text, AGENT_MEMORY_LOADED_LINE_CAP)
          return { scope: scope.key, label: scope.label, path: memoryPath(scope), lines, omitted }
        })
      ),

    search: async (
      scopes: readonly AgentMemoryScope[],
      query: string,
      limit = 20
    ): Promise<AgentMemorySearchHit[]> => {
      const hits: (AgentMemorySearchHit & { score: number })[] = []
      for (const scope of scopes) {
        const topics = (await files.markdownIn(join(scope.folder, 'topics'))).map((name) =>
          join('topics', name)
        )
        for (const file of ['MEMORY.md', 'archive.md', ...topics]) {
          const text = (await files.read(join(scope.folder, file))) ?? ''
          for (const hit of searchAgentMemoryText(text, query)) {
            hits.push({ scope: scope.key, file, ...hit })
          }
        }
      }
      return hits
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ scope, file, line }) => ({ scope, file, line }))
    },

    /** Applies a tidy-up's merges and retires; the lines that leave go to the scope's archive.md. */
    tidy: async (scope: AgentMemoryScope, change: BotMemoryChange, author: AgentMemoryAuthor) => {
      const made = await files.update(memoryPath(scope), AGENT_MEMORY_SEED, (before) => {
        const after = applyBotMemoryChange(before, change)
        return { text: after, result: botMemoryChange(before, after) }
      })
      await archive(scope, made.removed, 'tidied: merged or retired')
      return { historyId: await history.record(scope, author, made), change: made }
    },

    /** Changes newest first, as Settings shows them. */
    history: history.list,
    undo: history.undo,

    inbox: async () => parseAgentMemoryInbox((await files.read(inboxPath())) ?? ''),

    /** Keeps (saves) or drops inbox entries; `numbers` null means all of them. */
    resolveInbox: async (input: {
      action: 'keep' | 'drop'
      numbers: ReadonlySet<number> | null
    }): Promise<{ kept: string[]; dropped: string[]; refused: string[] }> => {
      const entries = parseAgentMemoryInbox((await files.read(inboxPath())) ?? '').filter(
        (entry) => input.numbers === null || input.numbers.has(entry.number)
      )
      const outcome: { kept: string[]; dropped: string[]; refused: string[] } = {
        kept: [],
        dropped: [],
        refused: []
      }
      for (const entry of entries) {
        const scope = scopeOfKey(deps.root(), entry.scopeKey)
        if (input.action === 'drop' || !scope) {
          outcome.dropped.push(entry.text)
          continue
        }
        const author = { source: entry.source, sessionId: null }
        const saved = await save(scope, entry.text, author, undefined, entry.date ?? undefined)
        outcome[saved.status === 'saved' ? 'kept' : 'refused'].push(entry.text)
      }
      const done = new Set(entries.map((entry) => entry.number))
      const gone = await files.update(inboxPath(), AGENT_MEMORY_INBOX_SEED, (text) => {
        const next = removeAgentMemoryInboxEntries(text, done)
        const left = new Set(next.split('\n'))
        return { text: next, result: text.split('\n').filter((line) => !left.has(line)) }
      })
      // A synced copy on another machine must not bring these back.
      if (gone.length > 0) {
        await files.append(
          join(deps.root(), 'removed.log'),
          inboxRemovalLog(gone, now().toISOString())
        )
      }
      return outcome
    },

    /** Facts from another memory, all to the inbox; ones already known are skipped. */
    importToInbox: async (
      facts: readonly { scope: AgentMemoryScope; fact: string }[],
      source: string
    ): Promise<{ queued: number; skipped: number }> => {
      let queued = 0
      for (const { scope, fact } of facts) {
        const result = await toInbox(scope, fact, { source, sessionId: null, personTyped: false })
        queued += result.status === 'inbox' ? 1 : 0
      }
      return { queued, skipped: facts.length - queued }
    }
  }
}

export type AgentMemoryService = ReturnType<typeof createAgentMemoryService>
