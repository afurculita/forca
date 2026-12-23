// Forca fork: `orca calls config`, `search` and `prep` (fleet/plans/calls.md, phase 3).
import { resolve } from 'node:path'
import { getOptionalStringFlag, getRequiredStringFlag } from '../../arguments/flags'
import type { CommandHandler } from '../../dispatch/dispatch'
import type { RuntimeClient } from '../../runtime/client'
import { printResult } from '../../output/command-result-output'
import type { Repo } from '../../../shared/repository/repo-types'
import { formatCallTime } from '../../../shared/fleet/calls/call-types'
import { callProjectSettings, type CallsConfig } from '../../../shared/fleet/calls/calls-config'
import type {
  CallPrep,
  CallSearchHit,
  CallUpcomingResult
} from '../../../shared/fleet/calls/call-find-types'
import { callLink } from '../../../shared/fleet/calls/call-notes'
import { expandHome, ownerName, repos, resolveProject, userError } from './calls-commands'

function list(text: string | undefined): string[] | undefined {
  if (text === undefined) {
    return undefined
  }
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

function configText(config: CallsConfig, all: Repo[], repoId: string | null): string {
  const lines = [
    `Krisp: ${config.krisp.enabled ? 'on' : 'off'}, folder ${config.krisp.folder}`,
    `Me: ${config.myName ?? '(your git user.name)'}`,
    'Calls store: ~/.orca/calls'
  ]
  const ids = repoId ? [repoId] : Object.keys(config.projects)
  for (const id of ids) {
    const s = callProjectSettings(config, id)
    const notes = s.notes === 'folder' ? `folder ${s.notesFolder ?? '(not set)'}` : s.notes
    const words = s.matchWords.length > 0 ? s.matchWords.join(', ') : 'none'
    const domains = s.matchDomains.length > 0 ? s.matchDomains.join(', ') : 'none'
    lines.push(
      `${ownerName(id, all)}: tasks to ${s.tasks}, others' items as ${s.othersItems}, decisions to ${s.decisions}, notes to ${notes}, review ${s.review}`,
      `  match words: ${words}; guest domains: ${domains}`
    )
  }
  if (!repoId && ids.length === 0) {
    lines.push(
      'Every project uses the defaults: tasks to its tracker, decisions to its knowledge base, notes stay in the calls store, every item reviewed.'
    )
  }
  return lines.join('\n')
}

function hitLine(hit: CallSearchHit, all: Repo[]): string {
  const at = hit.startMs === null ? '' : ` ${formatCallTime(hit.startMs)}`
  const who = hit.speaker ? `${hit.speaker}: ` : ''
  return [
    `${hit.title} (${(hit.startedAt ?? '').slice(0, 10)}, ${ownerName(hit.owner, all)})${at}`,
    `  ${who}${hit.snippet}`,
    `  ${callLink(hit.callId, hit.startMs)}`
  ].join('\n')
}

/** The Calls section under `orca search`: the top call matches, or nothing. Never fails the search. */
export async function printCallsSearch(
  client: RuntimeClient,
  json: boolean,
  query: string
): Promise<void> {
  if (json) {
    return
  }
  try {
    const { result } = await client.call<{ hits: CallSearchHit[] }>('fleetCalls.search', {
      query,
      limit: 5
    })
    if (result.hits.length === 0) {
      return
    }
    const all = (await client.call<{ repos: Repo[] }>('repo.list', {})).result.repos
    console.log(['', 'Calls:', ...result.hits.map((hit) => hitLine(hit, all))].join('\n'))
  } catch {
    // An older host without calls, or no runtime: the session results already printed.
  }
}

function prepText(prep: CallPrep, all: Repo[]): string {
  const name = ownerName(prep.owner, all)
  if (!prep.lastCall) {
    return `${name}: no calls in the last 60 days.`
  }
  const line = (item: CallPrep['open'][number]) =>
    `  - ${item.text}${item.owner ? ` (${item.owner})` : ''}  ${item.callDay} ${callLink(item.callId, item.startMs)}`
  return [
    `${name}: ${prep.calls} calls in 60 days, last "${prep.lastCall.title}" on ${prep.lastCall.day}`,
    prep.open.length > 0 ? 'Still open:' : 'Nothing left open.',
    ...prep.open.map(line),
    ...(prep.decisions.length > 0 ? ['Decided lately:', ...prep.decisions.map(line)] : [])
  ].join('\n')
}

export const FLEET_CALLS_FIND_HANDLERS: Record<string, CommandHandler> = {
  'calls config': async (context) => {
    const flag = (name: string) => getOptionalStringFlag(context.flags, name)
    const krisp = flag('krisp')
    if (krisp !== undefined && krisp !== 'on' && krisp !== 'off') {
      throw userError('--krisp takes on or off.')
    }
    const projectFlag = flag('project')
    const repoId = projectFlag ? (await resolveProject(context, projectFlag)).id : null
    const notesFolder = flag('notes-folder')
    const matchWords = list(flag('match-words'))
    const matchDomains = list(flag('match-domains'))
    const project = {
      ...(flag('others') ? { othersItems: flag('others') } : {}),
      ...(flag('decisions') ? { decisions: flag('decisions') } : {}),
      ...(flag('notes') ? { notes: flag('notes') } : {}),
      ...(flag('review') ? { review: flag('review') } : {}),
      ...(notesFolder ? { notesFolder: resolve(expandHome(notesFolder)) } : {}),
      ...(matchWords ? { matchWords } : {}),
      ...(matchDomains ? { matchDomains: matchDomains.map((d) => d.replace(/^@/, '')) } : {})
    }
    if (Object.keys(project).length > 0 && !repoId) {
      throw userError('Project settings need --project <name|id>.')
    }
    const krispFolder = flag('krisp-folder')
    const me = flag('me')
    const response = await context.client.call<{ config: CallsConfig }>('fleetCalls.config', {
      ...(krisp !== undefined ? { krispEnabled: krisp === 'on' } : {}),
      ...(me !== undefined ? { myName: me || null } : {}),
      ...(krispFolder ? { krispFolder: resolve(expandHome(krispFolder)) } : {}),
      ...(repoId && Object.keys(project).length > 0 ? { repoId, project } : {})
    })
    const all = await repos(context)
    printResult(response, context.json, ({ config }) => configText(config, all, repoId))
  },
  'calls search': async (context) => {
    const query = getRequiredStringFlag(context.flags, 'query')
    const project = getOptionalStringFlag(context.flags, 'project')
    const owner = project ? (await resolveProject(context, project)).id : undefined
    const response = await context.client.call<{ hits: CallSearchHit[] }>('fleetCalls.search', {
      query,
      ...(owner !== undefined ? { owner } : {})
    })
    const all = await repos(context)
    printResult(response, context.json, ({ hits }) =>
      hits.length === 0 ? 'No call says that.' : hits.map((hit) => hitLine(hit, all)).join('\n')
    )
  },
  'calls prep': async (context) => {
    const project = getOptionalStringFlag(context.flags, 'project')
    const all = await repos(context)
    if (project) {
      const owner = (await resolveProject(context, project)).id
      const response = await context.client.call<{ prep: CallPrep }>('fleetCalls.prep', { owner })
      printResult(response, context.json, ({ prep }) => prepText(prep, all))
      return
    }
    const response = await context.client.call<CallUpcomingResult>(
      'fleetCalls.upcoming',
      undefined,
      {
        timeoutMs: 30_000
      }
    )
    printResult(response, context.json, ({ connected, events }) => {
      if (!connected) {
        return 'No Google account is connected in Orca, so there is no calendar. Use --project <name|id>.'
      }
      if (events.length === 0) {
        return 'No events in the next 12 hours.'
      }
      return events
        .map((event) =>
          [
            `${event.start.slice(11, 16)} ${event.title}`,
            event.prep ? prepText(event.prep, all) : '  (no project guess)'
          ].join('\n')
        )
        .join('\n\n')
    })
  }
}
