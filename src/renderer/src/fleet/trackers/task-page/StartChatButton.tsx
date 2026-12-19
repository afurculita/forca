// Forca fork: "Start in a child" on a task page: a new chat for the task in a child workspace,
// told the task, the plan and the notes from the phase before (fleet/plans/work-in-forca.md, B).
// With the task's child still around it reads "Open child" (fleet/plans/child-workspaces.md, 5).
import type React from 'react'
import { ArrowUpRight, MessageSquarePlus } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { startPhaseChat } from '../sidebar/start-phase-chat'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { liveTaskChild } from '../work/task-child-model'

/** The workspace on screen when it is in the project, else the project's main one. */
function useProjectWorktreeId(repoId: string | null): string | null {
  return useAppStoreFields(['worktreesByRepo', 'activeWorktreeId'], (s) => {
    if (!repoId) {
      return null
    }
    const worktrees = selectWorktreesByRepo(s)[repoId] ?? []
    if (worktrees.some((w) => w.id === s.activeWorktreeId)) {
      return s.activeWorktreeId
    }
    return (worktrees.find((w) => w.isMainWorktree) ?? worktrees[0])?.id ?? null
  })
}

/** True while a child made for this task is still around. */
function useHasLiveChild(task: FleetTask | null): boolean {
  return useAppStoreFields(['worktreesByRepo', 'worktreeLineageById'], (s) =>
    task
      ? liveTaskChild(
          Object.values(selectWorktreesByRepo(s)).flat(),
          (id) => Boolean(s.worktreeLineageById[id]?.parentWorktreeId),
          task
        ) !== null
      : false
  )
}

/** Shown for open Local tasks whose project is open in Forca. */
export function StartChatButton({ task }: { task: FleetTask | null }): React.JSX.Element | null {
  const t = useTranslate()
  const repoId = task?.ref.adapter === 'local' ? task.ref.sourceId : null
  const worktreeId = useProjectWorktreeId(repoId)
  const target = useWorktreeRuntimeTarget(worktreeId)
  const hasChild = useHasLiveChild(task)
  if (!task || !worktreeId || !target || task.status?.category === 'done') {
    return null
  }
  return (
    <Button
      size="sm"
      variant="outline"
      data-forca-task-start={hasChild ? 'open-child' : 'child'}
      title={
        hasChild
          ? t(
              'fleet.taskPage.openChildTitle',
              'Open the child workspace already working on this task'
            )
          : t('fleet.taskPage.startChatTitle', 'Open a new chat for this task in a child workspace')
      }
      onClick={() =>
        void startPhaseChat({ target, worktreeId, ref: task.ref, source: 'task_page' })
      }
    >
      {hasChild ? <ArrowUpRight /> : <MessageSquarePlus />}
      {hasChild
        ? t('fleet.taskPage.openChild', 'Open child')
        : t('fleet.taskPage.startChat', 'Start in a child')}
    </Button>
  )
}
