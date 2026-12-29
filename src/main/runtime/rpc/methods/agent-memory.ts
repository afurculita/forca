// `orca memory …`: the shared agent memory, read and changed by any agent through one writer.
import { botMemoryLineKind } from '../../../../shared/bot-memory-line-kinds'
import {
  composeAgentMemoryFact,
  parseAgentMemoryKind
} from '../../../../shared/agent-memory/agent-memory-facts'
import {
  MemoryAdd,
  MemoryForget,
  MemoryHistory,
  MemoryImport,
  MemoryInboxResolve,
  MemoryReplace,
  MemorySearch,
  MemoryShow,
  MemoryUndo
} from '../../../../shared/rpc-contract/agent-memory-params'
import type { BotMemoryChange } from '../../../../shared/bot-memory-lines'
import { withAgentMemoryTopic } from '../../../../shared/agent-memory/agent-memory-topics'
import { agentMemoryCaller } from '../../../agent-memory/agent-memory-caller'
import { noteAgentMemoryChange } from '../../../agent-memory/agent-memory-chat-note'
import { heardOwnAgentMemoryChange } from '../../../agent-memory/agent-memory-turn-notice'
import { importAgentMemory } from '../../../agent-memory/agent-memory-other-import-run'
import { agentMemoryScopeOfKey } from '../../../agent-memory/agent-memory-overview'
import {
  agentMemory,
  agentMemoryRouted,
  agentMemoryScopes,
  agentMemoryTopics
} from '../../../agent-memory/agent-memory-runtime'
import { AGENT_MEMORY_TOPIC_METHODS } from './agent-memory-topic-methods'
import type { AgentMemoryScope } from '../../../agent-memory/agent-memory-scopes'
import { isPerson, requirePerson } from './agent-memory-person'
import { AGENT_MEMORY_SYNC_METHODS } from './agent-memory-sync-methods'
import { FLEET_MEMORY_LAYER_METHODS } from './fleet/fleet-memory-layers'
import { recallMemoryLayers } from '../../../fleet/memory-layers/memory-layers'
import { AGENT_MEMORY_REFLECT_METHODS } from './agent-memory-reflect-methods'
import { defineMethod, InvalidArgumentError, type RpcContext } from '../core'

type Where = {
  callerSessionId?: string
  workspaceId?: string
  cwd?: string
  scope?: string
  scopeKey?: string
  via?: 'mcp'
}
async function resolve(params: Where, context: RpcContext) {
  const found = await agentMemoryCaller(
    params.callerSessionId,
    context.pairedDeviceId,
    isPerson(context)
  )
  const { where, bot } = found
  // Another app through `orca memory mcp` has no chat; say so instead of "a terminal agent".
  const caller =
    params.via === 'mcp' && found.caller.sessionId === null && !found.caller.personTyped
      ? { ...found.caller, source: 'an app through orca memory mcp' }
      : found.caller
  const repos = context.runtime.parts.host.requireStore().getRepos()
  if (params.scopeKey) {
    const scope = agentMemoryScopeOfKey(repos, params.scopeKey)
    if (!scope) {
      throw new InvalidArgumentError(`There is no memory called "${params.scopeKey}".`)
    }
    return { caller, bot, scopes: [scope] }
  }
  const all = agentMemoryScopes(
    repos,
    where ?? { workspaceId: params.workspaceId, path: params.cwd }
  )
  const scopes =
    params.scope && params.scope !== 'all'
      ? all.filter((scope) => scope.kind === params.scope)
      : all
  if (scopes.length === 0) {
    throw new InvalidArgumentError(
      'This folder is not in a repo Orca knows, so it has no project memory. Use --scope you.'
    )
  }
  return { caller, bot, scopes }
}

/** Resolves a change; a bot's chat is refused, as the shared memory is read-only for bots. */
async function resolveWriter(params: Where, context: RpcContext) {
  const resolved = await resolve(params, context)
  if (resolved.bot) {
    throw new InvalidArgumentError(
      "A bot keeps its own memory: save this in your MEMORY.md. Your owner's shared memory is read-only for bots."
    )
  }
  return resolved
}

function kindOf(value: string | undefined) {
  if (value === undefined) {
    return null
  }
  const kind = parseAgentMemoryKind(value)
  if (!kind) {
    throw new InvalidArgumentError('--kind is one of rule, prefers, decided, lesson, fact.')
  }
  return kind
}

// Without --scope: the person's rules and preferences are theirs everywhere; the rest is the project's.
function addScope(scopes: readonly AgentMemoryScope[], fact: string, asked: string | undefined) {
  if (asked && asked !== 'all') {
    return scopes[0]
  }
  const kind = botMemoryLineKind(fact).kind
  const personal = kind === 'rule' || kind === 'preference'
  return (personal ? scopes.find((scope) => scope.kind === 'you') : scopes.at(-1)) ?? scopes[0]
}

const REFUSALS: Record<string, string> = {
  empty: 'The fact is empty.',
  'too-long': 'The fact is too long for one line. Keep it short; details go in a topic note.',
  secret: 'The fact looks like it holds a secret. Never save keys, tokens or passwords.',
  duplicate: 'Already saved',
  similar: 'A similar fact is already saved. If it changed, use `orca memory replace`',
  // Forca fork: health, money and family facts.
  sensitive:
    'Health, money and family facts are kept apart from the shared memory. Forget this one, then add it again with its topic',
  'private-off':
    'Health, money and family facts are not kept: the person has not turned that on in Settings → Memory. Do not save this anywhere else',
  'needs-person': 'A health, money or family rule is kept only when the person says it in this chat'
}

function refused<T extends { status: string; reason?: string; line?: string }>(result: T): T {
  if (result.status === 'refused' && result.reason) {
    const line = result.line ? `: "${result.line}"` : ''
    throw new InvalidArgumentError(`${REFUSALS[result.reason] ?? 'Refused'}${line}`)
  }
  return result
}

/** The chat that made a change shows it, with Undo. */
async function noted(
  sessionId: string | null,
  scopes: readonly AgentMemoryScope[],
  made: { scope?: string; historyId?: string | null; change?: BotMemoryChange }
): Promise<void> {
  const scope = scopes.find((candidate) => candidate.key === made.scope)
  if (sessionId && scope && made.change) {
    heardOwnAgentMemoryChange(sessionId, scope.key, made.change)
  }
  if (sessionId && scope && made.historyId && made.change) {
    await noteAgentMemoryChange({ id: made.historyId, sessionId, change: made.change }, scope.label)
  }
}

export const AGENT_MEMORY_METHODS = [
  defineMethod({
    name: 'memory.show',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryShow,
    handler: async (params, context) => {
      const { scopes } = await resolve(params, context)
      // Forca fork: --topic shows one topic in full.
      return {
        scopes: params.topic
          ? await agentMemoryRouted().showTopic(scopes, params.topic)
          : await agentMemoryRouted().show(scopes)
      }
    }
  }),
  defineMethod({
    name: 'memory.add',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryAdd,
    handler: async (params, context) => {
      const { caller, scopes } = await resolveWriter(params, context)
      const kind = kindOf(params.kind)
      const scope = addScope(scopes, composeAgentMemoryFact(params.fact, kind), params.scope)
      const input = { scope, text: params.fact, kind, caller, topic: params.topic }
      const result = refused(await agentMemoryRouted().add(input))
      if (result.status === 'saved') {
        await noted(caller.sessionId, scopes, result)
      }
      return result
    }
  }),
  defineMethod({
    name: 'memory.forget',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryForget,
    handler: async (params, context) => {
      const { caller, scopes } = await resolveWriter(params, context)
      const result = await agentMemoryRouted().forget({ scopes, words: params.words, caller })
      if (result.status === 'done') {
        await noted(caller.sessionId, scopes, result)
      }
      return result
    }
  }),
  defineMethod({
    name: 'memory.replace',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryReplace,
    handler: async (params, context) => {
      const { caller, scopes } = await resolveWriter(params, context)
      const kind = kindOf(params.kind)
      const result = await agentMemoryRouted().replace({
        scopes,
        words: params.words,
        // Forca fork: a named topic moves the fact (listed once it is saved); none keeps its own.
        text: withAgentMemoryTopic(
          params.with,
          params.topic ? await agentMemoryTopics().resolve(params.topic) : null
        ),
        kind,
        caller
      })
      if (result.status === 'done' && result.result) {
        const made = refused(result.result)
        if (made.status === 'saved') {
          await noted(caller.sessionId, scopes, made)
        }
      }
      return result
    }
  }),
  defineMethod({
    name: 'memory.search',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemorySearch,
    handler: async (params, context) => {
      const { scopes } = await resolve(params, context)
      // Forca fork: connected layers answer beside the memory, each within two seconds.
      const [hits, layers] = await Promise.all([
        agentMemoryRouted().search(scopes, params.query),
        recallMemoryLayers(params.query)
      ])
      return { hits, layers }
    }
  }),
  defineMethod({
    name: 'memory.inbox',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: null,
    handler: async () => ({ entries: await agentMemory().inbox() })
  }),
  defineMethod({
    name: 'memory.inboxResolve',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryInboxResolve,
    handler: async (params, context) => {
      if (params.action === 'keep') {
        requirePerson(context, 'keep inbox facts')
      }
      if (!params.all && (params.numbers ?? []).length === 0) {
        throw new InvalidArgumentError('Name the inbox numbers, or pass --all.')
      }
      return agentMemory().resolveInbox({
        action: params.action,
        numbers: params.all ? null : new Set(params.numbers)
      })
    }
  }),
  defineMethod({
    name: 'memory.import',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryImport,
    handler: async (params, context) => {
      const store = context.runtime.parts.host.requireStore()
      const known = {
        repos: store.getRepos(),
        worktreeIds: Object.keys(store.getAllWorktreeMeta()),
        bots: store.getBots?.() ?? []
      }
      return importAgentMemory(agentMemory(), known, params.source, params.from)
    }
  }),
  defineMethod({
    name: 'memory.history',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryHistory,
    handler: async (params) => ({ rows: await agentMemory().history(params.limit) })
  }),
  defineMethod({
    name: 'memory.undo',
    callers: { phone: 'refused', teammate: 'refused' },
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryUndo,
    handler: async (params, context) => {
      requirePerson(context, 'undo a memory change')
      const result = await agentMemoryRouted().undo(params.id)
      if (result.status === 'nothing') {
        throw new InvalidArgumentError('Nothing is left to undo: it was undone, or changed since.')
      }
      const scope = agentMemoryScopeOfKey(
        context.runtime.parts.host.requireStore().getRepos(),
        result.row.scope
      )
      await noteAgentMemoryChange(result.row, scope?.label ?? result.row.scope, true)
      return { undone: params.id }
    }
  }),
  ...AGENT_MEMORY_REFLECT_METHODS,
  ...AGENT_MEMORY_SYNC_METHODS,
  ...FLEET_MEMORY_LAYER_METHODS,
  ...AGENT_MEMORY_TOPIC_METHODS
]
