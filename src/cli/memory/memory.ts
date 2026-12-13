import type { AgentMemoryInboxEntry } from '../../shared/agent-memory/agent-memory-inbox'
import { getOptionalStringFlag } from '../arguments/flags'
import { callerChat } from '../automations/automation-caller-chat'
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import { printResult } from '../output/command-result-output'
import { RuntimeClientError } from '../runtime/connection/types'

type Shown = { scope: string; label: string; path: string; lines: string[]; omitted: number }
type AddResult = { status: 'saved' | 'inbox'; scope: string; line: string }
type MatchResult =
  | { status: 'none' }
  | { status: 'ambiguous'; lines: string[] }
  | { status: 'done'; scope: string; line: string; result?: AddResult }
type Resolved = { kept: string[]; dropped: string[]; refused: string[] }
type Imported = { folders: number; queued: number; skipped: number; unmatched: number }

/** Where this command runs: its chat, its terminal's workspace, its folder. */
function where({ flags, cwd }: HandlerContext) {
  const scope = getOptionalStringFlag(flags, 'scope')
  if (scope && !['you', 'project', 'all'].includes(scope)) {
    throw new RuntimeClientError('invalid_argument', '--scope is you, project or all.')
  }
  const workspaceId = process.env.ORCA_WORKTREE_ID
  return {
    ...callerChat(),
    ...(workspaceId ? { workspaceId } : {}),
    cwd,
    ...(scope ? { scope } : {})
  }
}

function required(ctx: HandlerContext, name: string, what: string): string {
  const value = getOptionalStringFlag(ctx.flags, name)
  if (!value) {
    throw new RuntimeClientError('invalid_argument', `Missing ${what}.`)
  }
  return value
}

function matched(result: MatchResult, words: string): Extract<MatchResult, { status: 'done' }> {
  if (result.status === 'none') {
    throw new RuntimeClientError('invalid_argument', `No saved fact holds all of: ${words}`)
  }
  if (result.status === 'ambiguous') {
    const lines = result.lines.map((line) => `  - ${line}`).join('\n')
    throw new RuntimeClientError(
      'invalid_argument',
      `Several facts match; use more words:\n${lines}`
    )
  }
  return result
}

const added = (result: AddResult): string =>
  result.status === 'saved'
    ? `Saved to ${result.scope}: ${result.line}`
    : `Waiting in the inbox for the person's yes: ${result.line}\nThey review it with: orca memory inbox`

function inboxNumbers(ctx: HandlerContext): { numbers?: number[]; all?: boolean } {
  const value = required(ctx, 'numbers', 'the inbox numbers (or all)')
  if (value === 'all') {
    return { all: true }
  }
  const numbers = value.split(',').map((part) => Number(part.trim()))
  if (numbers.some((number) => !Number.isInteger(number) || number < 1)) {
    throw new RuntimeClientError('invalid_argument', 'Name inbox numbers like 1,3 or all.')
  }
  return { numbers }
}

const resolvedText = (result: Resolved): string =>
  [
    result.kept.length > 0 ? `Kept ${result.kept.length}.` : '',
    result.dropped.length > 0 ? `Dropped ${result.dropped.length}.` : '',
    result.refused.length > 0
      ? `Not kept, already saved or too close to a saved fact:\n${result.refused.map((line) => `  - ${line}`).join('\n')}`
      : ''
  ]
    .filter(Boolean)
    .join('\n') || 'Nothing changed.'

export const MEMORY_HANDLERS: Record<string, CommandHandler> = {
  'memory show': async (ctx) => {
    const result = await ctx.client.call<{ scopes: Shown[] }>('memory.show', where(ctx))
    printResult(result, ctx.json, ({ scopes }) =>
      scopes
        .map((scope) => {
          const lines = scope.lines.length > 0 ? scope.lines.join('\n') : '(empty)'
          const more = scope.omitted > 0 ? `\n(${scope.omitted} more lines not shown)` : ''
          return `## ${scope.label} (${scope.path})\n${lines}${more}`
        })
        .join('\n\n')
    )
  },
  'memory add': async (ctx) => {
    const fact = required(ctx, 'fact', 'the fact')
    const kind = getOptionalStringFlag(ctx.flags, 'kind')
    const result = await ctx.client.call<AddResult>('memory.add', {
      ...where(ctx),
      fact,
      ...(kind ? { kind } : {})
    })
    printResult(result, ctx.json, added)
  },
  'memory forget': async (ctx) => {
    const words = required(ctx, 'words', 'the words of the line to forget')
    const result = await ctx.client.call<MatchResult>('memory.forget', { ...where(ctx), words })
    printResult(result, ctx.json, (value) => `Forgot: ${matched(value, words).line}`)
  },
  'memory replace': async (ctx) => {
    const words = required(ctx, 'words', 'the words of the line to replace')
    const next = required(ctx, 'with', '--with "<new fact>"')
    const kind = getOptionalStringFlag(ctx.flags, 'kind')
    const result = await ctx.client.call<MatchResult>('memory.replace', {
      ...where(ctx),
      words,
      with: next,
      ...(kind ? { kind } : {})
    })
    printResult(result, ctx.json, (value) => {
      const done = matched(value, words)
      return done.result?.status === 'inbox'
        ? `The change waits in the inbox for the person's yes; the old line stays until then.\n${added(done.result)}`
        : `Replaced: ${done.line}\n     with: ${done.result?.line ?? next}`
    })
  },
  'memory search': async (ctx) => {
    const query = required(ctx, 'query', 'the search words')
    const result = await ctx.client.call<{ hits: { scope: string; file: string; line: string }[] }>(
      'memory.search',
      { ...where(ctx), query }
    )
    printResult(result, ctx.json, ({ hits }) =>
      hits.length === 0
        ? 'No saved fact or note matches. For past conversations, try orca search.'
        : hits.map((hit) => `[${hit.scope}] ${hit.file}: ${hit.line}`).join('\n')
    )
  },
  'memory inbox': async (ctx) => {
    const result = await ctx.client.call<{ entries: AgentMemoryInboxEntry[] }>('memory.inbox')
    printResult(result, ctx.json, ({ entries }) =>
      entries.length === 0
        ? 'The inbox is empty.'
        : [
            ...entries.map((entry) => {
              const from = entry.source ? ` (from ${entry.source})` : ''
              return `${entry.number}. [${entry.scopeKey}] ${entry.text}${from}`
            }),
            '',
            'Keep with: orca memory keep <n>[,<n>...]|all   Drop with: orca memory drop <n>|all'
          ].join('\n')
    )
  },
  'memory keep': async (ctx) => {
    const result = await ctx.client.call<Resolved>('memory.inboxResolve', {
      action: 'keep',
      ...inboxNumbers(ctx)
    })
    printResult(result, ctx.json, resolvedText)
  },
  'memory drop': async (ctx) => {
    const result = await ctx.client.call<Resolved>('memory.inboxResolve', {
      action: 'drop',
      ...inboxNumbers(ctx)
    })
    printResult(result, ctx.json, resolvedText)
  },
  'memory import': async (ctx) => {
    const source = required(ctx, 'source', 'what to import (claude)')
    if (source !== 'claude') {
      throw new RuntimeClientError('invalid_argument', 'Only claude can be imported for now.')
    }
    const from = getOptionalStringFlag(ctx.flags, 'from')
    const result = await ctx.client.call<Imported>('memory.import', {
      source,
      ...(from ? { from } : {})
    })
    printResult(result, ctx.json, (value) => {
      const unmatched =
        value.unmatched > 0
          ? `\n${value.unmatched} folders belong to no repo Orca knows; only their personal facts came in.`
          : ''
      return `Read ${value.folders} Claude memory folders. ${value.queued} facts wait in the inbox; ${value.skipped} repeated a fact already saved or waiting.${unmatched}\nReview with: orca memory inbox`
    })
  }
}
