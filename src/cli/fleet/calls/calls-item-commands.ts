// Forca fork: `orca calls extract|items|review|apply`, phase 2 of fleet/plans/calls.md.
import { getOptionalStringFlag, getRequiredStringFlag } from '../../arguments/flags'
import type { CommandHandler, HandlerContext } from '../../dispatch/dispatch'
import { printResult } from '../../output/command-result-output'
import type { RuntimeRpcSuccess } from '../../../shared/remote-runtime/rpc/runtime-rpc-envelope'
import { CALL_OWNER_YOU } from '../../../shared/fleet/calls/call-types'
import { callProjectSettings, type CallsConfig } from '../../../shared/fleet/calls/calls-config'
import {
  CALL_ITEM_KIND_ORDER,
  type CallExtract,
  type CallItemReview,
  type CallItemTarget,
  callItemTarget
} from '../../../shared/fleet/calls/call-items'
import { type CallResult, userError } from './calls-commands'

const ITEM_TARGET_WORDS: Record<CallItemTarget, string> = {
  task: 'new task',
  comment: 'comment',
  decision: 'decision file',
  notes: 'notes'
}

function itemLines(extract: CallExtract, settings: Parameters<typeof callItemTarget>[1]): string {
  const lines = [extract.summary, '']
  for (const kind of CALL_ITEM_KIND_ORDER) {
    for (const item of extract.items.filter((candidate) => candidate.kind === kind)) {
      const target = item.applied
        ? `done: ${item.applied.ref || item.applied.target}`
        : `→ ${ITEM_TARGET_WORDS[callItemTarget(item, settings)]}${item.taskKey ? ` ${item.taskKey}` : ''}`
      const extra = [item.owner, item.due].filter(Boolean).join(', ')
      lines.push(
        `${item.id}\t${item.review}\t${kind}\t${item.text}${extra ? ` (${extra})` : ''}\t${target}`
      )
    }
  }
  return lines.join('\n')
}

async function itemSettings(
  context: HandlerContext,
  owner: string | null
): Promise<Parameters<typeof callItemTarget>[1]> {
  const forProject = owner !== null && owner !== CALL_OWNER_YOU
  if (!forProject) {
    return { forProject, othersAsTasks: false, decisionsToKnowledgeBase: false }
  }
  const { result } = await context.client.call<{ config: CallsConfig }>('fleetCalls.config', {})
  const settings = callProjectSettings(result.config, owner)
  return {
    forProject,
    othersAsTasks: settings.othersItems === 'tasks',
    decisionsToKnowledgeBase: settings.decisions === 'knowledge-base'
  }
}

function idList(value: string | undefined, extract: CallExtract | null): string[] {
  if (value === undefined) {
    return []
  }
  if (value.trim() === 'all') {
    return extract?.items.filter((item) => !item.applied).map((item) => item.id) ?? []
  }
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

async function showItems(
  context: HandlerContext,
  id: string,
  response: RuntimeRpcSuccess<{ extract: CallExtract | null }>
): Promise<void> {
  const call = await context.client.call<CallResult>('fleetCalls.show', { id })
  const settings = await itemSettings(context, call.result.meta.owner)
  printResult(response, context.json, ({ extract }) =>
    extract ? itemLines(extract, settings) : 'No items yet. Run `orca calls extract <id>`.'
  )
}

export const FLEET_CALLS_ITEM_HANDLERS: Record<string, CommandHandler> = {
  'calls extract': async (context: HandlerContext) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const response = await context.client.call<{ extract: CallExtract }>(
      'fleetCalls.extract',
      { id },
      { timeoutMs: 11 * 60_000 }
    )
    await showItems(context, id, response)
  },
  'calls items': async (context: HandlerContext) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    await showItems(
      context,
      id,
      await context.client.call<{ extract: CallExtract | null }>('fleetCalls.items', { id })
    )
  },
  'calls review': async (context: HandlerContext) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const current = (
      await context.client.call<{ extract: CallExtract | null }>('fleetCalls.items', { id })
    ).result.extract
    const changes = new Map<string, { itemId: string; review?: CallItemReview; text?: string }>()
    const change = (itemId: string) => changes.get(itemId) ?? { itemId }
    for (const itemId of idList(getOptionalStringFlag(context.flags, 'keep'), current)) {
      changes.set(itemId, { ...change(itemId), review: 'kept' })
    }
    for (const itemId of idList(getOptionalStringFlag(context.flags, 'drop'), current)) {
      changes.set(itemId, { ...change(itemId), review: 'dropped' })
    }
    const item = getOptionalStringFlag(context.flags, 'item')
    const text = getOptionalStringFlag(context.flags, 'text')
    if ((item === undefined) !== (text === undefined)) {
      throw userError('--item and --text go together.')
    }
    if (item && text) {
      changes.set(item, { ...change(item), text })
    }
    if (changes.size === 0) {
      throw userError('Give --keep, --drop, or --item with --text.')
    }
    await showItems(
      context,
      id,
      await context.client.call<{ extract: CallExtract }>('fleetCalls.review', {
        id,
        changes: [...changes.values()]
      })
    )
  },
  'calls apply': async (context: HandlerContext) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const response = await context.client.call<{
      extract: CallExtract
      applied: number
      notesPath: string
    }>('fleetCalls.apply', { id }, { timeoutMs: 120_000 })
    printResult(response, context.json, ({ extract, applied, notesPath }) => {
      const sent = extract.items
        .filter((entry) => entry.applied && entry.applied.target !== 'notes')
        .map(
          (entry) => `${entry.id}\t${entry.applied?.target}\t${entry.applied?.ref}\t${entry.text}`
        )
      return [`Applied ${applied} item(s). Notes: ${notesPath}`, ...sent].join('\n')
    })
  }
}
