// Forca fork: handlers for `orca calls` (fleet/plans/calls.md, phases 1 and 3).
import { readFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { homedir } from 'node:os'
import { getOptionalStringFlag, getRequiredStringFlag } from '../../arguments/flags'
import type { CommandHandler, HandlerContext } from '../../dispatch/dispatch'
import { printResult } from '../../output/command-result-output'
import { RuntimeClientError } from '../../runtime/connection/types'
import type { Repo } from '../../../shared/repository/repo-types'
import {
  CALL_OWNER_YOU,
  type CallMeta,
  type CallTranscript,
  formatCallTime,
  listSpeakerLabels,
  speakerDisplayName
} from '../../../shared/fleet/calls/call-types'
import type { CallWithGuess } from '../../../shared/fleet/calls/call-guess'

export function userError(message: string): RuntimeClientError {
  return new RuntimeClientError('invalid_argument', message)
}

export function expandHome(path: string): string {
  return path === '~' || path.startsWith('~/') ? `${homedir()}${path.slice(1)}` : path
}

export async function repos(context: HandlerContext): Promise<Repo[]> {
  const { result } = await context.client.call<{ repos: Repo[] }>('repo.list', {})
  return result.repos
}

/** A project by id or name (case does not matter). */
export async function resolveProject(context: HandlerContext, value: string): Promise<Repo> {
  const all = await repos(context)
  const lower = value.toLowerCase()
  const match =
    all.find((repo) => repo.id === value) ??
    all.find((repo) => repo.displayName.toLowerCase() === lower) ??
    all.find((repo) => basename(repo.path).toLowerCase() === lower)
  if (!match) {
    throw userError(`No project "${value}". Projects: ${all.map((r) => r.displayName).join(', ')}`)
  }
  return match
}

/** --project, --you or --none to an owner; undefined when none is given. */
async function ownerFlag(context: HandlerContext): Promise<string | null | undefined> {
  const project = getOptionalStringFlag(context.flags, 'project')
  const you = context.flags.get('you') === true
  const none = context.flags.get('none') === true
  if ([project !== undefined, you, none].filter(Boolean).length > 1) {
    throw userError('Use only one of --project, --you and --none.')
  }
  if (project !== undefined) {
    return (await resolveProject(context, project)).id
  }
  return you ? CALL_OWNER_YOU : none ? null : undefined
}

export function ownerName(owner: string | null, all: Repo[]): string {
  if (owner === null) {
    return 'unassigned'
  }
  if (owner === CALL_OWNER_YOU) {
    return 'you'
  }
  return all.find((repo) => repo.id === owner)?.displayName ?? owner
}

function day(meta: CallMeta): string {
  const at = meta.startedAt ?? meta.importedAt
  return new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function length(meta: CallMeta): string {
  return meta.durationMs === null ? '' : formatCallTime(meta.durationMs)
}

function callLine(meta: CallWithGuess, all: Repo[]): string {
  const guess = meta.guess ? ` (looks like ${ownerName(meta.guess.owner, all)})` : ''
  return [
    meta.id,
    day(meta),
    length(meta),
    meta.state,
    `${ownerName(meta.owner, all)}${guess}`,
    meta.title
  ].join('\t')
}

function transcriptText(meta: CallMeta, transcript: CallTranscript): string {
  return transcript.segments
    .map((segment) => {
      const time = segment.startMs === null ? '' : `[${formatCallTime(segment.startMs)}] `
      const who = segment.speaker ? `${speakerDisplayName(meta, segment.speaker)}: ` : ''
      return `${time}${who}${segment.text}`
    })
    .join('\n')
}

/** "Speaker 1=Katrina; Speaker 2=Dan" to a map. */
export function parseSpeakerPairs(text: string): Record<string, string> {
  const names: Record<string, string> = {}
  for (const pair of text.split(/[;\n]/)) {
    if (!pair.trim()) {
      continue
    }
    const at = pair.indexOf('=')
    if (at <= 0) {
      throw userError(`"${pair.trim()}" is not "label=name".`)
    }
    names[pair.slice(0, at).trim()] = pair.slice(at + 1).trim()
  }
  return names
}

/** The project Forca guessed for a call; an error when it has none. */
async function guessOf(context: HandlerContext, id: string): Promise<string> {
  const { result } = await context.client.call<{ calls: CallWithGuess[] }>('fleetCalls.list', {})
  const call = result.calls.find((entry) => entry.id === id)
  if (!call?.guess) {
    throw userError(`No project guess for ${id}. Use --project <name|id> instead.`)
  }
  return call.guess.owner
}

export type CallResult = { meta: CallMeta; transcript: CallTranscript }

export const FLEET_CALLS_HANDLERS: Record<string, CommandHandler> = {
  'calls list': async (context) => {
    const state = getOptionalStringFlag(context.flags, 'state')
    const owner = context.flags.get('unassigned') === true ? null : await ownerFlag(context)
    const response = await context.client.call<{ calls: CallWithGuess[] }>('fleetCalls.list', {
      ...(owner !== undefined ? { owner } : {}),
      ...(state ? { state } : {})
    })
    const all = await repos(context)
    printResult(response, context.json, ({ calls }) =>
      calls.length === 0 ? 'No calls.' : calls.map((call) => callLine(call, all)).join('\n')
    )
  },
  'calls show': async (context) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const response = await context.client.call<CallResult>('fleetCalls.show', { id })
    const all = await repos(context)
    const withTranscript = context.flags.get('transcript') === true
    printResult(response, context.json, ({ meta, transcript }) => {
      const speakers = listSpeakerLabels(transcript)
        .map((label) => speakerDisplayName(meta, label))
        .join(', ')
      const head = [
        meta.title,
        `${day(meta)}  ${length(meta)}  ${meta.source}  ${meta.state}  ${ownerName(meta.owner, all)}`,
        `Speakers: ${speakers || 'none named'}`,
        `Link: forca://call/${meta.id}`
      ]
      return withTranscript
        ? `${head.join('\n')}\n\n${transcriptText(meta, transcript)}`
        : head.join('\n')
    })
  },
  'calls import': async (context) => {
    const file = resolve(context.cwd, expandHome(getRequiredStringFlag(context.flags, 'file')))
    const text = await readFile(file, 'utf8').catch(() => {
      throw userError(`Cannot read ${file}.`)
    })
    const owner = await ownerFlag(context)
    const response = await context.client.call<{ meta: CallMeta; added: boolean }>(
      'fleetCalls.import',
      { fileName: basename(file), text, ...(owner !== undefined ? { owner } : {}) },
      { timeoutMs: 30_000 }
    )
    printResult(response, context.json, ({ meta, added }) =>
      added ? `Imported ${meta.id}: ${meta.title}` : `Already imported as ${meta.id}: ${meta.title}`
    )
  },
  'calls assign': async (context) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const owner =
      context.flags.get('guess') === true ? await guessOf(context, id) : await ownerFlag(context)
    if (owner === undefined) {
      throw userError('Give --project <name|id>, --you, --none or --guess.')
    }
    const response = await context.client.call<{ call: CallMeta }>('fleetCalls.update', {
      id,
      owner
    })
    const all = await repos(context)
    printResult(response, context.json, ({ call }) => `${call.id} → ${ownerName(call.owner, all)}`)
  },
  'calls speakers': async (context) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const set = getOptionalStringFlag(context.flags, 'set')
    if (set !== undefined) {
      await context.client.call('fleetCalls.update', { id, speakerNames: parseSpeakerPairs(set) })
    }
    const response = await context.client.call<CallResult>('fleetCalls.show', { id })
    printResult(response, context.json, ({ meta, transcript }) => {
      const counts = new Map<string, number>()
      for (const segment of transcript.segments) {
        counts.set(segment.speaker, (counts.get(segment.speaker) ?? 0) + 1)
      }
      return listSpeakerLabels(transcript)
        .map((label) => {
          const name = meta.speakerNames[label]
          return `${label}${name ? ` = ${name}` : ''}\t${counts.get(label) ?? 0} lines`
        })
        .join('\n')
    })
  },
  'calls ignore': async (context) => {
    const id = getRequiredStringFlag(context.flags, 'id')
    const undo = context.flags.get('undo') === true
    const current = await context.client.call<CallResult>('fleetCalls.show', { id })
    const state = undo ? (current.result.meta.owner ? 'assigned' : 'new') : 'ignored'
    const response = await context.client.call<{ call: CallMeta }>('fleetCalls.update', {
      id,
      state
    })
    printResult(response, context.json, ({ call }) => `${call.id} is ${call.state}`)
  },
  'calls scan': async (context) => {
    const response = await context.client.call<{
      krisp: { folder: string; found: boolean; added: string[]; skipped: number }
    }>('fleetCalls.scan', undefined, { timeoutMs: 60_000 })
    printResult(response, context.json, ({ krisp }) =>
      krisp.found
        ? `Krisp: ${krisp.added.length} new, ${krisp.skipped} already in (${krisp.folder})`
        : `Krisp folder not found: ${krisp.folder}`
    )
  }
}
