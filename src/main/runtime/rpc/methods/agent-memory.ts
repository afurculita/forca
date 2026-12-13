// `orca memory …`: the shared agent memory, read and changed by any agent through one writer.
import { botMemoryLineKind } from '../../../../shared/bot-memory-line-kinds'
import {
  composeAgentMemoryFact,
  parseAgentMemoryKind
} from '../../../../shared/agent-memory/agent-memory-facts'
import {
  MemoryAdd,
  MemoryForget,
  MemoryImport,
  MemoryInboxResolve,
  MemoryReplace,
  MemorySearch,
  MemoryShow
} from '../../../../shared/rpc-contract/agent-memory-params'
import { agentMemoryCaller } from '../../../agent-memory/agent-memory-caller'
import { importClaudeAutoMemory } from '../../../agent-memory/agent-memory-claude-import-run'
import { agentMemory, agentMemoryScopes } from '../../../agent-memory/agent-memory-runtime'
import type { AgentMemoryScope } from '../../../agent-memory/agent-memory-scopes'
import { defineMethod, InvalidArgumentError, type RpcContext } from '../core'

type Where = { callerSessionId?: string; workspaceId?: string; cwd?: string; scope?: string }
async function resolve(params: Where, context: RpcContext) {
  const { caller, where } = await agentMemoryCaller(params.callerSessionId, context.pairedDeviceId)
  const all = agentMemoryScopes(
    context.runtime.requireStore().getRepos(),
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
  return { caller, scopes }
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
  similar: 'A similar fact is already saved. If it changed, use `orca memory replace`'
}

function refused(result: { status: string; reason?: string; line?: string }) {
  if (result.status === 'refused' && result.reason) {
    const line = result.line ? `: "${result.line}"` : ''
    throw new InvalidArgumentError(`${REFUSALS[result.reason] ?? 'Refused'}${line}`)
  }
  return result
}

export const AGENT_MEMORY_METHODS = [
  defineMethod({
    name: 'memory.show',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryShow,
    handler: async (params, context) => {
      const { scopes } = await resolve(params, context)
      return { scopes: await agentMemory().show(scopes) }
    }
  }),
  defineMethod({
    name: 'memory.add',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryAdd,
    handler: async (params, context) => {
      const { caller, scopes } = await resolve(params, context)
      const kind = kindOf(params.kind)
      const scope = addScope(scopes, composeAgentMemoryFact(params.fact, kind), params.scope)
      return refused(await agentMemory().add({ scope, text: params.fact, kind, caller }))
    }
  }),
  defineMethod({
    name: 'memory.forget',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryForget,
    handler: async (params, context) => {
      const { caller, scopes } = await resolve(params, context)
      return agentMemory().forget({ scopes, words: params.words, caller })
    }
  }),
  defineMethod({
    name: 'memory.replace',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryReplace,
    handler: async (params, context) => {
      const { caller, scopes } = await resolve(params, context)
      const kind = kindOf(params.kind)
      const result = await agentMemory().replace({
        scopes,
        words: params.words,
        text: params.with,
        kind,
        caller
      })
      if (result.status === 'done' && result.result) {
        refused(result.result)
      }
      return result
    }
  }),
  defineMethod({
    name: 'memory.search',
    permission: 'workspace',
    share: 'not-shared',
    params: MemorySearch,
    handler: async (params, context) => {
      const { scopes } = await resolve(params, context)
      return { hits: await agentMemory().search(scopes, params.query) }
    }
  }),
  defineMethod({
    name: 'memory.inbox',
    permission: 'workspace',
    share: 'not-shared',
    params: null,
    handler: async () => ({ entries: await agentMemory().inbox() })
  }),
  defineMethod({
    name: 'memory.inboxResolve',
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryInboxResolve,
    handler: async (params) => {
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
    permission: 'workspace',
    share: 'not-shared',
    params: MemoryImport,
    handler: async (params, context) => {
      const store = context.runtime.requireStore()
      const known = {
        repos: store.getRepos(),
        worktreeIds: Object.keys(store.getAllWorktreeMeta())
      }
      return importClaudeAutoMemory(agentMemory(), known, params.from)
    }
  })
]
