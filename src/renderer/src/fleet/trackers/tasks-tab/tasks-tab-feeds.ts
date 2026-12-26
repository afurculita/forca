// Forca fork (FOR-547): the Decisions log and Activity feed of a project, and the chats they name,
// loaded from the workspace's host (fleet/plans/tasks-redesign.md, "Decisions" and "Activity").
import { useCallback, useEffect, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { ProjectActivity } from '../../../../../shared/fleet/trackers/activity-types'
import type { ChatFacts } from '../../../../../shared/fleet/trackers/chat-facts-types'
import type { MemoryDecision } from '../../../../../shared/fleet/trackers/decision-log-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'
import { installVisibleRefresh } from '../../visible-refresh'

const SLOW = { timeoutMs: 45_000 }

export type TasksTabFeeds = {
  decisions: (projectId: string) => Promise<MemoryDecision[]>
  activity: (projectId: string, since: string) => Promise<ProjectActivity>
  chatFacts: (sessionIds: string[]) => Promise<ChatFacts[]>
}

export function tasksTabFeeds(client: FleetTrackersClient): TasksTabFeeds {
  const { target } = client
  return {
    decisions: (projectId) =>
      callRuntimeRpc<MemoryDecision[]>(target, 'fleetTrackers.decisions', { projectId }, SLOW),
    activity: (projectId, since) =>
      callRuntimeRpc<ProjectActivity>(
        target,
        'fleetTrackers.activity',
        { projectId, since, offsetMinutes: -new Date().getTimezoneOffset() },
        SLOW
      ),
    chatFacts: (sessionIds) =>
      sessionIds.length === 0
        ? Promise.resolve([])
        : callRuntimeRpc<ChatFacts[]>(target, 'fleetTrackers.chatFacts', { sessionIds }, SLOW)
  }
}

export type Loaded<T> = { data: T | null; error: string | null; reload: () => void }

const POLL_MS = 60_000

/** Loads `load` now, again when it changes, when tasks change anywhere and every minute on screen. */
export function useLoaded<T>(load: () => Promise<T>): Loaded<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [round, setRound] = useState(0)
  const reload = useCallback(() => setRound((value) => value + 1), [])
  useEffect(() => {
    let live = true
    load().then(
      (next) => {
        if (live) {
          setData(next)
          setError(null)
        }
      },
      (caught: unknown) => {
        if (live) {
          setError(errorText(caught))
        }
      }
    )
    return () => {
      live = false
    }
  }, [load, round])
  useEffect(() => onFleetTasksChanged(reload), [reload])
  useEffect(() => installVisibleRefresh(reload, POLL_MS), [reload])
  return { data, error, reload }
}
