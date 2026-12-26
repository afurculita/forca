// Forca fork: facts the Now and Tasks views add to the task list: the chats linked to tasks (are
// they working?), commit counts by task key, and the pull request of a task's workspace.
import { useEffect, useMemo, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { ProjectActivity } from '../../../../../../shared/fleet/trackers/activity-types'
import type { CheckOutcome } from '../../../../../../shared/fleet/trackers/task-history'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskRef
} from '../../../../../../shared/fleet/trackers/tracker-types'
import { installVisibleRefresh } from '../../../visible-refresh'
import { onFleetTasksChanged, notifyFleetTasksChanged } from '../../work/fleet-task-change-events'
import { linkedFleetItems } from '../../work/fleet-task-links'
import { refFromFleetTaskUri } from '../../../../../../shared/fleet/trackers/fleet-task-status-match'

// A chat moves between working and waiting often; the Now view should not lag far behind.
const CHAT_POLL_MS = 15_000
// Commit counts reach this far back; older work has its commits on the task page.
const COMMIT_DAYS = 180
const NO_IDS = ''

export type ChatFactsBySession = ReadonlyMap<string, ChatFacts>
export type CountsByKey = ReadonlyMap<string, number>

/** Facts of the given chats, kept current while the window shows. */
export function useChatFacts(
  target: RuntimeClientTarget,
  sessionIds: readonly string[]
): ChatFactsBySession {
  const idsKey = [...new Set(sessionIds)].sort().slice(0, 200).join('\n') || NO_IDS
  const [facts, setFacts] = useState<{ key: string; byId: ChatFactsBySession }>({
    key: NO_IDS,
    byId: new Map()
  })
  const [tick, setTick] = useState(0)
  useEffect(() => installVisibleRefresh(() => setTick((n) => n + 1), CHAT_POLL_MS), [])
  useEffect(() => {
    if (idsKey === NO_IDS) {
      return
    }
    let live = true
    callRuntimeRpc<ChatFacts[]>(target, 'fleetTrackers.chatFacts', {
      sessionIds: idsKey.split('\n')
    })
      .then((list) => {
        if (live) {
          setFacts({ key: idsKey, byId: new Map(list.map((entry) => [entry.sessionId, entry])) })
        }
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [idsKey, target, tick])
  return useMemo(() => (facts.key === idsKey ? facts.byId : new Map()), [facts, idsKey])
}

/** How many commits name each task key on their `Task:` line, over the last months. */
export function useCommitCounts(target: RuntimeClientTarget, projectId: string): CountsByKey {
  const [counts, setCounts] = useState<{ projectId: string; byKey: CountsByKey } | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => onFleetTasksChanged(() => setTick((n) => n + 1)), [])
  useEffect(() => {
    let live = true
    const now = Date.now()
    callRuntimeRpc<ProjectActivity>(target, 'fleetTrackers.activity', {
      projectId,
      since: new Date(now - COMMIT_DAYS * 86_400_000).toISOString(),
      until: new Date(now).toISOString()
    })
      .then((activity) => {
        const byKey = new Map<string, number>()
        for (const day of activity.days) {
          for (const item of day.items) {
            if (item.kind === 'commit') {
              for (const key of item.taskKeys) {
                byKey.set(key, (byKey.get(key) ?? 0) + 1)
              }
            }
          }
        }
        if (live) {
          setCounts({ projectId, byKey })
        }
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [projectId, target, tick])
  return useMemo(
    () => (counts?.projectId === projectId ? counts.byKey : new Map()),
    [counts, projectId]
  )
}

/** The pull request number of each task whose workspace has one, by task link. */
export function usePullRequestsByTask(projectId: string): ReadonlyMap<string, number> {
  // A joined string keeps the selector stable while the workspaces do not change.
  const joined = useAppStoreKey('worktreesByRepo', (byRepo) =>
    (byRepo[projectId] ?? [])
      .flatMap((worktree) =>
        worktree.linkedPR === null
          ? []
          : linkedFleetItems(worktree).flatMap((item) => {
              const ref = refFromFleetTaskUri(item.url)
              return ref ? [`${fleetTaskUri(ref)} ${worktree.linkedPR}`] : []
            })
      )
      .join('\n')
  )
  return useMemo(
    () =>
      new Map(
        joined
          .split('\n')
          .filter(Boolean)
          .map((line) => {
            const [uri, pr] = line.split(' ')
            return [uri, Number(pr)] as const
          })
      ),
    [joined]
  )
}

/** Saves a check's result; the task then closes. */
export async function recordCheckResult(
  target: RuntimeClientTarget,
  ref: FleetTaskRef,
  outcome: CheckOutcome,
  note: string
): Promise<FleetTask> {
  const task = await callRuntimeRpc<FleetTask>(target, 'fleetTrackers.checkResult', {
    ref,
    outcome,
    ...(note.trim() ? { note: note.trim() } : {})
  })
  notifyFleetTasksChanged()
  return task
}
