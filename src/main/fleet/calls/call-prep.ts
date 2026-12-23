// Forca fork: the prep card (fleet/plans/calls.md, phase 3): what is still open from a project's
// earlier calls, and the next calendar events with their prep when Google is connected.
import type { Repo } from '../../../shared/repository/repo-types'
import type { CallItem } from '../../../shared/fleet/calls/call-items'
import type { CallMeta } from '../../../shared/fleet/calls/call-types'
import type {
  CallPrep,
  CallPrepItem,
  CallUpcomingResult
} from '../../../shared/fleet/calls/call-find-types'
import { guessCallProject } from '../../../shared/fleet/calls/call-guess'
import { listCalls } from './calls-store'
import { readCallExtract } from './calls-extract-store'
import { guessProjects } from './call-guess-run'
import { upcomingEvents } from './call-calendar'

const LOOK_BACK_MS = 60 * 24 * 3_600_000
const MAX_CALLS = 5
const MAX_DECISION_CALLS = 3
const UPCOMING_HOURS = 12

function prepItem(meta: CallMeta, item: CallItem): CallPrepItem {
  return {
    kind: item.kind,
    text: item.text,
    owner: item.owner,
    callId: meta.id,
    callTitle: meta.title,
    callDay: (meta.startedAt ?? meta.importedAt).slice(0, 10),
    startMs: item.startMs
  }
}

function isOpen(item: CallItem): boolean {
  if (item.review === 'dropped') {
    return false
  }
  if (item.kind === 'question' || item.kind === 'others-action') {
    // Sent to a task means it is tracked there now.
    return item.applied?.target !== 'task'
  }
  return item.kind === 'follow-up' && !item.applied
}

export async function callPrep(root: string, owner: string, now = Date.now()): Promise<CallPrep> {
  const calls = (await listCalls(root)).filter(
    (meta) =>
      meta.owner === owner &&
      meta.state !== 'ignored' &&
      now - Date.parse(meta.startedAt ?? meta.importedAt) <= LOOK_BACK_MS
  )
  const open: CallPrepItem[] = []
  const decisions: CallPrepItem[] = []
  for (const [index, meta] of calls.slice(0, MAX_CALLS).entries()) {
    const extract = await readCallExtract(root, meta.id)
    for (const item of extract?.items ?? []) {
      if (isOpen(item)) {
        open.push(prepItem(meta, item))
      } else if (
        item.kind === 'decision' &&
        item.review !== 'dropped' &&
        index < MAX_DECISION_CALLS
      ) {
        decisions.push(prepItem(meta, item))
      }
    }
  }
  const last = calls[0]
  return {
    owner,
    calls: calls.length,
    lastCall: last
      ? { id: last.id, title: last.title, day: (last.startedAt ?? last.importedAt).slice(0, 10) }
      : null,
    open,
    decisions
  }
}

export async function upcomingCallPrep(
  root: string,
  repos: readonly Repo[]
): Promise<CallUpcomingResult> {
  const events = await upcomingEvents(UPCOMING_HOURS)
  if (events === null) {
    return { connected: false, events: [] }
  }
  const projects = await guessProjects(root, repos)
  return {
    connected: true,
    events: await Promise.all(
      events.map(async (event) => {
        const guess = guessCallProject({ title: event.title, text: '', event }, projects)
        return {
          title: event.title,
          start: event.start,
          end: event.end,
          owner: guess?.owner ?? null,
          prep: guess ? await callPrep(root, guess.owner) : null
        }
      })
    )
  }
}
