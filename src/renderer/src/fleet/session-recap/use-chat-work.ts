// Forca fork: what a chat worked on: its goals for the recap (fleet/plans/work-tracking.md, phase C)
// and its task for the task bar and tab key (fleet/plans/tasks-redesign.md, In a chat). Read when
// shown, when a turn starts or ends, every half minute while the agent works, and when a task
// changes in this window. Readers of one chat share one read.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { ChatGoalWork, ChatWork } from '../../../../shared/fleet/trackers/overview-types'
import { fleetTrackersClient, type FleetTrackersClient } from '../trackers/fleet-trackers-client'
import { installVisibleRefresh } from '../visible-refresh'
import { onFleetTasksChanged } from '../trackers/work/fleet-task-change-events'
import { publishChatTask } from '../trackers/sidebar/chat-task-index'

const NONE: readonly ChatGoalWork[] = []
const WORKING_POLL_MS = 30_000

/** `null`: the host has no tasks, or is too old to say. */
const works = new Map<string, ChatWork | null>()
const reading = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

function read(client: FleetTrackersClient, chatId: string): Promise<void> {
  const running = reading.get(chatId)
  if (running) {
    return running
  }
  const next = client
    .chatWork(chatId)
    .then((work): ChatWork | null => work)
    // A host without tasks, or an older one without this method, shows nothing.
    .catch(() => null)
    .then((work) => {
      works.set(chatId, work)
      if (work) {
        publishChatTask(chatId, work.bar?.task ?? work.current ?? null)
      }
      for (const listener of listeners) {
        listener()
      }
    })
    .finally(() => reading.delete(chatId))
  reading.set(chatId, next)
  return next
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The chat's whole read; undefined until the first one lands, null on a host without tasks. */
export function useChatWorkRead({
  target,
  chatId,
  working,
  enabled = true
}: {
  target: RuntimeClientTarget
  chatId: string
  working: boolean
  enabled?: boolean
}): ChatWork | null | undefined {
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const [tick, setTick] = useState(0)
  useEffect(() => onFleetTasksChanged(() => setTick((n) => n + 1)), [])
  useEffect(() => {
    if (!working || !enabled) {
      return
    }
    return installVisibleRefresh(() => setTick((n) => n + 1), WORKING_POLL_MS)
  }, [enabled, working])
  useEffect(() => {
    if (enabled) {
      void read(client, chatId)
    }
  }, [chatId, client, enabled, tick, working])
  return useSyncExternalStore(subscribe, () => works.get(chatId))
}

export function useChatWork(args: {
  target: RuntimeClientTarget
  chatId: string
  working: boolean
  enabled?: boolean
}): readonly ChatGoalWork[] {
  const work = useChatWorkRead(args)
  const shown = args.enabled !== false
  return shown && work?.goals.length ? work.goals : NONE
}
