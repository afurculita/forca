// Forca fork (FOR-546): what the plan page reads beyond the project's tasks: its chats' facts, each
// started phase's commits and the handoff notes old phases left only as comments.
import { useEffect, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import { handoffNote } from '../../../../../../../shared/fleet/trackers/phase-start'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../../../fleet-trackers-client'
import { phaseState } from '../../ui/task-glyphs'
import { NO_FACTS, type PlanFacts } from './plan-model'

const MAX_CHATS = 200

async function settled<T>(
  items: readonly FleetTaskSummary[],
  load: (task: FleetTaskSummary) => Promise<T>
): Promise<Map<string, T>> {
  const results = await Promise.allSettled(items.map(load))
  const map = new Map<string, T>()
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      map.set(items[index].ref.id, result.value)
    }
  })
  return map
}

export function usePlanFacts(
  client: FleetTrackersClient,
  goal: FleetGoal,
  tasks: readonly FleetTaskSummary[],
  phases: readonly FleetTaskSummary[]
): PlanFacts {
  const [facts, setFacts] = useState<PlanFacts>(NO_FACTS)
  // Reload when a task of the plan changes, not on every new array of the same tasks.
  const version = `${goal.planChat ?? ''}|${tasks.map((task) => `${task.ref.id}@${task.updatedAt ?? ''}`).join(',')}`

  useEffect(() => {
    let live = true
    const sessionIds = [
      ...new Set([
        ...(goal.planChat ? [goal.planChat] : []),
        ...tasks.flatMap((task) => task.planning?.chats ?? [])
      ])
    ].slice(0, MAX_CHATS)
    const started = phases.filter((phase) => phaseState(phase.status) !== 'todo')
    const unwritten = phases.filter(
      (phase) =>
        phaseState(phase.status) === 'done' &&
        !phase.history?.some((event) => event.kind === 'finished' && event.handoff.trim())
    )
    const chatFacts: Promise<ChatFacts[]> = sessionIds.length
      ? callRuntimeRpc<ChatFacts[]>(client.target, 'fleetTrackers.chatFacts', {
          sessionIds
        }).catch(() => [])
      : Promise.resolve([])
    void Promise.all([
      chatFacts,
      settled<TaskCommits>(started, (phase) => client.commits(phase.ref)),
      settled(unwritten, async (phase) => handoffNote(await client.comments(phase.ref)) ?? '')
    ]).then(([chats, commits, handoffs]) => {
      if (live) {
        setFacts({
          chats: new Map(chats.map((chat) => [chat.sessionId, chat])),
          commits,
          handoffs: new Map([...handoffs].filter(([, note]) => note))
        })
      }
    })
    return () => {
      live = false
    }
    // `version` stands for the tasks and goal read here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, version])

  return facts
}
