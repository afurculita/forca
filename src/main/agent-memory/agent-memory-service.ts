// The shared agent memory's one writer. Agents ask through `orca memory`; this checks each fact,
// tags who saved it, sends lines that speak for the person to the inbox unless they typed them,
// and records every change in history.jsonl.
import { join } from 'node:path'
import type { BotMemoryKind } from '../../shared/bot-memory-line-kinds'
import {
  addBotMemoryFact,
  type BotMemoryFact,
  botMemoryDate,
  forgetBotMemoryFact,
  loadedBotMemoryLines,
  tagBotMemoryChanges
} from '../../shared/bot-memory-lines'
import { redactSecretLike } from '../../shared/crash-reporting/crash-report-redaction'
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
import type { AgentMemoryFiles } from './agent-memory-files'
import { type AgentMemoryScope, scopeOfKey } from './agent-memory-scopes'

export type AgentMemoryCaller = {
  /** Who saved it, as Orca knows it ("Codex chat \"fix login\""); null for the person. */
  source: string | null
  /** The turn this came from was opened by the person's own typed words. */
  personTyped: boolean
}

export type AgentMemoryAddResult =
  | { status: 'saved'; scope: string; line: string }
  | { status: 'inbox'; scope: string; line: string }
  | ({ status: 'refused' } & AgentMemoryFactRefusal)

export type AgentMemoryMatchResult =
  | { status: 'none' }
  | { status: 'ambiguous'; lines: string[] }
  | { status: 'done'; scope: string; line: string; result?: AgentMemoryAddResult }

export type AgentMemoryShown = {
  scope: string
  label: string
  path: string
  lines: string[]
  omitted: number
}

export type AgentMemorySearchHit = { scope: string; file: string; line: string }

const memoryPath = (scope: AgentMemoryScope): string => join(scope.folder, 'MEMORY.md')

export function createAgentMemoryService(deps: {
  files: AgentMemoryFiles
  root: () => string
  now?: () => Date
}) {
  const { files } = deps
  const now = deps.now ?? (() => new Date())
  const inboxPath = (): string => join(deps.root(), 'inbox.md')

  const record = async (
    scope: AgentMemoryScope,
    by: string | null,
    change: { added: string[]; removed: string[] }
  ): Promise<void> => {
    const row = {
      at: now().toISOString(),
      scope: scope.key,
      by: by ?? 'you',
      added: change.added.map(redactSecretLike),
      removed: change.removed.map(redactSecretLike)
    }
    await files.append(join(deps.root(), 'history.jsonl'), `${JSON.stringify(row)}\n`)
  }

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
    source: string | null,
    replacing?: BotMemoryFact,
    date = botMemoryDate(now())
  ): Promise<AgentMemoryAddResult> => {
    const result = await files.update<AgentMemoryAddResult>(
      memoryPath(scope),
      AGENT_MEMORY_SEED,
      (before) => {
        const base = replacing ? forgetBotMemoryFact(before, replacing) : before
        const refusal = refuseAgentMemoryFact(base, fact)
        if (refusal) {
          return { text: before, result: { status: 'refused', ...refusal } }
        }
        const after = tagBotMemoryChanges(base, addBotMemoryFact(base, fact, date), source)
        return { text: after, result: { status: 'saved', scope: scope.key, line: fact } }
      }
    )
    if (result.status === 'saved') {
      await record(scope, source, { added: [fact], removed: replacing ? [replacing.text] : [] })
    }
    return result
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
        : save(input.scope, fact, input.caller.source)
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
      await files.update(memoryPath(scope), AGENT_MEMORY_SEED, (text) => ({
        text: forgetBotMemoryFact(text, fact),
        result: undefined
      }))
      await record(scope, input.caller.source, { added: [], removed: [fact.text] })
      return { status: 'done', scope: scope.key, line: fact.text }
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
          : await save(scope, next, input.caller.source, fact)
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
        const saved = await save(
          scope,
          entry.text,
          entry.source,
          undefined,
          entry.date ?? undefined
        )
        outcome[saved.status === 'saved' ? 'kept' : 'refused'].push(entry.text)
      }
      const done = new Set(entries.map((entry) => entry.number))
      await files.update(inboxPath(), AGENT_MEMORY_INBOX_SEED, (text) => ({
        text: removeAgentMemoryInboxEntries(text, done),
        result: undefined
      }))
      return outcome
    },

    /** Facts from another memory, all to the inbox; ones already known are skipped. */
    importToInbox: async (
      facts: readonly { scope: AgentMemoryScope; fact: string }[],
      source: string
    ): Promise<{ queued: number; skipped: number }> => {
      let queued = 0
      for (const { scope, fact } of facts) {
        const result = await toInbox(scope, fact, { source, personTyped: false })
        queued += result.status === 'inbox' ? 1 : 0
      }
      return { queued, skipped: facts.length - queued }
    }
  }
}

export type AgentMemoryService = ReturnType<typeof createAgentMemoryService>
