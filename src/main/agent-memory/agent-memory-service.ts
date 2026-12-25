// The shared agent memory's one writer. Agents ask through `orca memory`; this checks each fact,
// tags who saved it, sends lines that speak for the person to the inbox unless they typed them,
// and records every change in history.jsonl.
import { join } from 'node:path'
import type { BotMemoryKind } from '../../shared/bot-memory-line-kinds'
import {
  addBotMemoryFact,
  applyBotMemoryChange,
  editBotMemoryFact,
  type BotMemoryChange,
  type BotMemoryFact,
  botMemoryChange,
  botMemoryDate,
  tagBotMemoryChanges
} from '../../shared/bot-memory-lines'
import {
  AGENT_MEMORY_SEED,
  type AgentMemoryFactRefusal,
  composeAgentMemoryFact,
  refuseAgentMemoryFact,
  speaksForPerson
} from '../../shared/agent-memory/agent-memory-facts'
import {
  AGENT_MEMORY_INBOX_SEED,
  addAgentMemoryInboxEntry,
  parseAgentMemoryInbox,
  removeAgentMemoryInboxEntries
} from '../../shared/agent-memory/agent-memory-inbox'
import { inboxRemovalLog } from '../../shared/agent-memory/agent-memory-sync-merge'
import {
  isSensitiveAgentMemoryFact,
  keepAgentMemoryTopic
} from '../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryFiles } from './agent-memory-files'
import {
  type AgentMemoryAuthor,
  agentMemoryFile as memoryPath,
  archiveEndedLines,
  createAgentMemoryHistory
} from './agent-memory-history'
import { type AgentMemoryScope, scopeOfKey } from './agent-memory-scopes'
import { knowledgeFolder } from './agent-memory-knowledge'
import { type AgentMemorySearchHit, searchScopes } from './agent-memory-search'
import { findOneAgentMemoryFact, showAgentMemoryTopic } from './agent-memory-find'
import { sortUntaggedYouFacts } from '../../shared/agent-memory/agent-memory-topic-sort'
import { type AgentMemoryShown, shownScope } from './agent-memory-shown'
import type { AgentMemoryTopicStore } from './agent-memory-topic-store'

export type { AgentMemoryShown }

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

export type { AgentMemorySearchHit }

export function createAgentMemoryService(deps: {
  files: AgentMemoryFiles
  root: () => string
  now?: () => Date
  /** Forca fork: You topics sessions read only through search. */
  askedTopics?: () => Promise<ReadonlySet<string>>
  /** Forca fork: this is the private store, which keeps health, money and family facts, inbox-free. */
  private?: boolean
  /** Forca fork: files each You fact under a topic, and lists a new topic once its fact is saved. */
  topics?: Pick<AgentMemoryTopicStore, 'tag' | 'saved' | 'list'>
}) {
  const { files } = deps
  const now = deps.now ?? (() => new Date())
  const inboxPath = (): string => join(deps.root(), 'inbox.md')
  // Forca fork: a search that reaches You reaches the general knowledge notes too.
  const knowledgeOf = (scopes: readonly AgentMemoryScope[]): string | null =>
    !deps.private && scopes.some((scope) => scope.kind === 'you')
      ? knowledgeFolder(deps.root())
      : null
  const history = createAgentMemoryHistory({ files, root: deps.root, now })

  const archive = (scope: AgentMemoryScope, removed: BotMemoryChange['removed'], why: string) =>
    archiveEndedLines(files, scope, removed, `until ${botMemoryDate(now())} (${why})`)

  // Forca fork: the synced memory never takes a health, money or family fact.
  const fenced = (fact: string): AgentMemoryAddResult | null =>
    !deps.private && isSensitiveAgentMemoryFact(fact)
      ? { status: 'refused', reason: 'sensitive', line: fact }
      : null

  // Forca fork: every fact that reaches a You memory carries a topic, whoever saves it.
  const tag = async (
    scope: AgentMemoryScope,
    text: string,
    kind: BotMemoryKind | null,
    topic?: string | null
  ): Promise<string> => (deps.topics ? deps.topics.tag(scope, text, kind, topic) : text)
  const order = async (): Promise<string[]> =>
    deps.topics ? (await deps.topics.list()).map((topic) => topic.id) : []

  const toInbox = async (
    scope: AgentMemoryScope,
    fact: string,
    caller: AgentMemoryCaller
  ): Promise<AgentMemoryAddResult> => {
    // A private rule waits in no inbox: the person says it, or it is not kept.
    const fence: AgentMemoryAddResult | null = deps.private
      ? { status: 'refused', reason: 'needs-person', line: fact }
      : fenced(fact)
    if (fence) {
      return fence
    }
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
    const fence = fenced(fact)
    if (fence) {
      return fence
    }
    type Made =
      | ({ status: 'refused' } & AgentMemoryFactRefusal)
      | { status: 'saved'; change: BotMemoryChange }
    const made = await files.update<Made>(memoryPath(scope), AGENT_MEMORY_SEED, (before) => {
      const base = replacing ? editBotMemoryFact(before, replacing, '') : before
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
    const started = (await deps.topics?.saved(scope, fact)) ?? null
    const historyId = await history.record(scope, author, made.change, undefined, started)
    if (replacing) {
      await archive(scope, made.change.removed, `replaced by: ${fact}`)
    }
    return { status: 'saved', scope: scope.key, line: fact, historyId, change: made.change }
  }

  const findOne = (scopes: readonly AgentMemoryScope[], words: string) =>
    findOneAgentMemoryFact(files, scopes, words)

  return {
    tag,

    add: async (input: {
      scope: AgentMemoryScope
      text: string
      kind: BotMemoryKind | null
      caller: AgentMemoryCaller
      /** Forca fork: the You topic the fact joins; none lets its kind or words choose. */
      topic?: string | null
    }): Promise<AgentMemoryAddResult> => {
      const text = await tag(input.scope, input.text, input.kind, input.topic)
      const fact = composeAgentMemoryFact(text, input.kind)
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
        const after = editBotMemoryFact(before, fact, '')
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
      // Forca fork: a fact rewritten without a topic stays in the one it was in.
      const next = keepAgentMemoryTopic(fact.text, composeAgentMemoryFact(input.text, input.kind))
      // Changing what the person said waits for their yes, like saving it would.
      const ownerLine = speaksForPerson(next) || speaksForPerson(fact.text)
      const result =
        ownerLine && !input.caller.personTyped
          ? await toInbox(scope, next, input.caller)
          : await save(scope, next, input.caller, fact)
      return { status: 'done', scope: scope.key, line: fact.text, result }
    },

    /** Forca fork: one topic's facts in full, loaded or not, for `orca memory show --topic`. */
    showTopic: (scope: AgentMemoryScope, topic: string): Promise<AgentMemoryShown> =>
      showAgentMemoryTopic(files, scope, topic),

    show: async (scopes: readonly AgentMemoryScope[]): Promise<AgentMemoryShown[]> =>
      Promise.all(scopes.map((scope) => shownScope(files, scope, deps.askedTopics, order))),

    search: (scopes: readonly AgentMemoryScope[], query: string, limit = 20) =>
      searchScopes(files, scopes, query, limit, knowledgeOf(scopes)),

    /** Applies a tidy-up's merges and retires; the lines that leave go to the scope's archive.md. */
    tidy: async (scope: AgentMemoryScope, change: BotMemoryChange, author: AgentMemoryAuthor) => {
      const made = await files.update(memoryPath(scope), AGENT_MEMORY_SEED, (before) => {
        const after = applyBotMemoryChange(before, change)
        return { text: after, result: botMemoryChange(before, after) }
      })
      await archive(scope, made.removed, 'tidied: merged or retired')
      return { historyId: await history.record(scope, author, made), change: made }
    },

    /**
     * Forca fork: files the You facts saved before topics existed under the topic their kind or
     * words imply, as one History row the person can undo. Facts nothing fits stay unsorted.
     */
    sortTopics: async (scope: AgentMemoryScope, author: AgentMemoryAuthor): Promise<number> => {
      const change = await files.update(memoryPath(scope), AGENT_MEMORY_SEED, (before) => {
        const after = sortUntaggedYouFacts(before)
        return { text: after, result: botMemoryChange(before, after) }
      })
      if (change.added.length === 0) {
        return 0
      }
      await history.record(scope, author, change)
      return change.added.length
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
        const tagged = await tag(scope, fact, null, null)
        const result = await toInbox(scope, tagged, { source, sessionId: null, personTyped: false })
        queued += result.status === 'inbox' ? 1 : 0
      }
      return { queued, skipped: facts.length - queued }
    }
  }
}

export type AgentMemoryService = ReturnType<typeof createAgentMemoryService>
