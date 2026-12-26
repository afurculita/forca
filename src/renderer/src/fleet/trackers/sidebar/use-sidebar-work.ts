// Forca fork: the Work section's data for the current workspace's project
// (fleet/plans/work-in-forca.md, phase A).
import { useEffect, useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { fleetTaskUri } from '../../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import { sidebarWork, type SidebarWork } from '../../../../../shared/fleet/trackers/sidebar-work'
import { fleetTrackersClient } from '../fleet-trackers-client'
import { useFleetScope } from '../scope/use-fleet-scope'
import { linkedFleetItems } from '../work/fleet-task-links'
import { publishChatTasks } from './chat-task-index'

const NO_CHATS = ''

/** The workspace on screen, if any. */
export function useActiveWorktree(): Worktree | null {
  const id = useAppStoreKey('activeWorktreeId')
  return useAppStoreKey('worktreesByRepo', (byRepo) =>
    id
      ? (Object.values(byRepo)
          .flat()
          .find((w) => w.id === id) ?? null)
      : null
  )
}

export function useSidebarWork(
  worktree: Worktree,
  target: RuntimeClientTarget
): { work: SidebarWork | null; goals: readonly FleetGoal[]; error: string | null } {
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const { data, error } = useFleetScope(client, { kind: 'project', id: worktree.repoId })
  // A joined string keeps the selector stable while the tabs do not change.
  const chatKey = useAppStoreKey(
    'unifiedTabsByWorktree',
    (tabs) =>
      tabs[worktree.id]
        ?.filter((tab) => tab.contentType === 'agent-session')
        .map((tab) => tab.entityId)
        .join('\n') ?? NO_CHATS
  )
  const work = useMemo(() => {
    if (!data) {
      return null
    }
    const linked = new Set(
      linkedFleetItems(worktree).flatMap((item) => {
        const ref = refFromFleetTaskUri(item.url)
        return ref ? [fleetTaskUri(ref)] : []
      })
    )
    const chatIds = new Set(chatKey.split('\n').filter(Boolean))
    return sidebarWork(data.tasks, data.goals, { chatIds, linked, projectId: worktree.repoId })
  }, [chatKey, data, worktree])

  useEffect(() => {
    if (work) {
      publishChatTasks(work.chatTask)
    }
  }, [work])

  return { work, goals: data?.goals ?? [], error }
}
