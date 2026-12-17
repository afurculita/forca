// Forca fork: "Start chat" on a task page: a new chat for the task in a workspace of its project,
// told the task, the plan and the notes from the phase before (fleet/plans/work-in-forca.md, B).
import type React from 'react'
import { MessageSquarePlus } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { startPhaseChat } from '../sidebar/start-phase-chat'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'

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

/** Shown for open Local tasks whose project is open in Forca. */
export function StartChatButton({ task }: { task: FleetTask | null }): React.JSX.Element | null {
  const t = useTranslate()
  const repoId = task?.ref.adapter === 'local' ? task.ref.sourceId : null
  const worktreeId = useProjectWorktreeId(repoId)
  const target = useWorktreeRuntimeTarget(worktreeId)
  if (!task || !worktreeId || !target || task.status?.category === 'done') {
    return null
  }
  return (
    <Button
      size="sm"
      variant="outline"
      title={t('fleet.taskPage.startChatTitle', 'Open a new chat for this task in this project')}
      onClick={() =>
        void startPhaseChat({ target, worktreeId, ref: task.ref, source: 'task_page' })
      }
    >
      <MessageSquarePlus />
      {t('fleet.taskPage.startChat', 'Start chat')}
    </Button>
  )
}
