// Forca fork: moves fleet tasks as their workspaces' work moves (fleet/plans/task-projects.md, phase 2).
// Loaded lazily by fleet-auto-status-observer.ts, so the store's startup graph stays small.
import { toast } from 'sonner'
import type { AppState } from '@/store/types'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { selectWorktreeCardReviewState } from '@/components/sidebar/workspace-card/review/worktree-card-review-resolution'
import { isWorktreeRetiredByRemoval } from '../../../../../shared/worktree/removal/removal-visibility'
import type { WorkspaceAttachment, Worktree } from '../../../../../shared/worktree/types'
import {
  getRepoExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import {
  autoStatusMove,
  furthestEvent,
  type WorkEvent
} from '../../../../../shared/fleet/trackers/fleet-auto-status'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'
import { linkedFleetItems, resolveLinkedTaskRef } from './fleet-task-links'
import {
  autoStatusSince,
  isAutoStatusEnabled,
  readHandled,
  writeHandled
} from './fleet-auto-status-memory'
import { notifyFleetTasksChanged } from './fleet-task-change-events'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'

// Caches (PR state) fill in after startup; what an older workspace shows in its first
// two minutes is adopted, not acted on.
const ADOPT_WINDOW_MS = 120_000
// Workspace clocks and this one can differ a little.
const CLOCK_SLACK_MS = 60_000

type Move = { worktree: Worktree; item: WorkspaceAttachment; event: WorkEvent }

/** Linked workspaces seen in the last run, so one that vanishes can be checked for an archive. */
const lastSeen = new Map<string, { worktree: Worktree; hostId: ExecutionHostId }>()

/** Event keys for one workspace and linked task. */
const eventKey = (worktree: Worktree, item: WorkspaceAttachment, event: string) =>
  `${worktree.id}\u0000${item.url}\u0000${event}`

/** What is true of a workspace's work right now. */
function eventsNow(state: AppState, worktree: Worktree): WorkEvent[] {
  const repo = state.repos.find((candidate) => candidate.id === worktree.repoId)
  const review = selectWorktreeCardReviewState(state, worktree, repo)
  const events: WorkEvent[] = ['started']
  if (review === 'open' || review === 'draft') {
    events.push('review')
  }
  if (review === 'merged' || worktree.isArchived) {
    events.push('done')
  }
  return events
}

/** New events per linked task; marks them handled so each one acts once. */
export function collectMoves(
  state: AppState,
  handled: Map<string, number>,
  since: number,
  now: number,
  seen: Map<string, { worktree: Worktree; hostId: ExecutionHostId }>
): Move[] {
  const moves: Move[] = []
  for (const worktree of Object.values(selectWorktreesByRepo(state)).flat()) {
    if (isWorktreeRetiredByRemoval(worktree)) {
      continue
    }
    const items = linkedFleetItems(worktree)
    if (items.length === 0) {
      continue
    }
    const repo = state.repos.find((candidate) => candidate.id === worktree.repoId)
    seen.set(worktree.id, { worktree, hostId: repo ? getRepoExecutionHostId(repo) : 'local' })
    const events = eventsNow(state, worktree)
    const isNew = (worktree.createdAt ?? 0) >= since - CLOCK_SLACK_MS
    for (const item of items) {
      const adoptedAt = handled.get(eventKey(worktree, item, 'adopted'))
      if (!isNew && (adoptedAt === undefined || now - adoptedAt < ADOPT_WINDOW_MS)) {
        handled.set(eventKey(worktree, item, 'adopted'), adoptedAt ?? now)
        events.forEach((event) => handled.set(eventKey(worktree, item, event), now))
        continue
      }
      const fresh = events.filter((event) => !handled.has(eventKey(worktree, item, event)))
      fresh.forEach((event) => handled.set(eventKey(worktree, item, event), now))
      const event = furthestEvent(fresh)
      if (event) {
        moves.push({ worktree, item, event })
      }
    }
  }
  return moves
}

function reason(move: Move): string {
  const name = move.worktree.displayName
  switch (move.event) {
    case 'started':
      return `Work started in ${name}.`
    case 'review':
      return `A pull request is open in ${name}.`
    case 'done':
      return move.worktree.isArchived
        ? `${name} was archived.`
        : `The pull request in ${name} was merged.`
  }
}

async function applyMove(move: Move): Promise<void> {
  const target = ipcOrRuntimeTargetForHostId(move.item.taskSourceContext?.hostId) ?? {
    kind: 'local' as const
  }
  const client = fleetTrackersClient(target)
  const ref = await resolveLinkedTaskRef(move.item, client)
  if (!ref) {
    return
  }
  const [task, fields] = await Promise.all([
    client.get(ref),
    client.fields(ref.adapter, ref.sourceId)
  ])
  const next = autoStatusMove(move.event, task.status, fields.statuses)
  if (!next) {
    return
  }
  const previous = task.status
  await client.update(ref, { statusId: next.id })
  notifyFleetTasksChanged()
  toast.success(`${task.key} moved to ${next.label}`, {
    description: reason(move),
    action: previous
      ? {
          label: 'Undo',
          onClick: () => {
            client
              .update(ref, { statusId: previous.id })
              .then(notifyFleetTasksChanged)
              .catch((error: unknown) =>
                toast.error('Could not undo the move', { description: errorText(error) })
              )
          }
        }
      : undefined
  })
}

/** Workspaces that left the list since the last run and were archived, not deleted. */
async function archivedMoves(
  gone: { worktree: Worktree; hostId: ExecutionHostId }[],
  handled: Map<string, number>
): Promise<Move[]> {
  const byHost = new Map<ExecutionHostId, Worktree[]>()
  for (const { worktree, hostId } of gone) {
    byHost.set(hostId, [...(byHost.get(hostId) ?? []), worktree])
  }
  const moves: Move[] = []
  for (const [hostId, worktrees] of byHost) {
    const client = fleetTrackersClient(ipcOrRuntimeTargetForHostId(hostId) ?? { kind: 'local' })
    const archived = new Set(await client.archivedWorkspaces(worktrees.map((w) => w.id)))
    for (const worktree of worktrees.filter((w) => archived.has(w.id))) {
      for (const item of linkedFleetItems(worktree)) {
        const key = eventKey(worktree, item, 'done')
        if (!handled.has(key)) {
          handled.set(key, Date.now())
          moves.push({ worktree: { ...worktree, isArchived: true }, item, event: 'done' })
        }
      }
    }
  }
  return moves
}

export async function runFleetAutoStatus(state: AppState): Promise<void> {
  if (!isAutoStatusEnabled()) {
    lastSeen.clear()
    return
  }
  const handled = readHandled()
  const seen = new Map<string, { worktree: Worktree; hostId: ExecutionHostId }>()
  const moves = collectMoves(state, handled, autoStatusSince(), Date.now(), seen)
  const gone = [...lastSeen.entries()].filter(([id]) => !seen.has(id)).map(([, entry]) => entry)
  lastSeen.clear()
  seen.forEach((entry, id) => lastSeen.set(id, entry))
  if (gone.length > 0) {
    moves.push(...(await archivedMoves(gone, handled).catch(() => [])))
  }
  writeHandled(handled)
  for (const move of moves) {
    try {
      await applyMove(move)
    } catch (error) {
      toast.error('Could not move the linked task', { description: errorText(error) })
    }
  }
}
