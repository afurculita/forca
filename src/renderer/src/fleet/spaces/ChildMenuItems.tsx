// Forca fork: the child items at the top of a workspace's right-click menu
// (fleet/plans/child-workspaces.md, step 6): New child (the Start box set to "In a child of <name>"),
// the child's finishing action, and Move under… (the parent picker, with None at its top). They
// replace the old "Parent & Children" submenu.
import { FolderTree, GitBranchPlus, GitMerge } from 'lucide-react'
import { useAppStore } from '@/store'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import type { WorktreeContextMenuModel } from '@/components/sidebar/workspace-actions/context-menu/use-worktree-context-menu-model'
import { BRANCH_SOURCE_KEYS, canBranchChatWorktree } from '../chat-worktrees/chat-worktree-launch'
import {
  MERGE_PARENT_KEYS,
  mergeIntoParent,
  mergeParentName
} from '../chat-worktrees/merge-into-parent-action'
import { openStartBoxInChild } from '../start-box/start-box-store'
import { finishText, runFinish } from './ChildFinish'
import { openMergePreviewOnScreen } from './MergePreview'
import { useOwnChildStatuses } from './use-own-child-statuses'

/** New child: opens the Start box in this workspace, set to start the chat in a child of it. */
function startNewChild(worktreeId: string): void {
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorktree(worktreeId, { sidebarRevealBehavior: 'auto' })
  }
  // After the menu has closed and handed focus back, so the box keeps it.
  window.setTimeout(() => openStartBoxInChild(), 0)
}

/** Merge opens the preview at a Merge button on screen; with none on screen it merges at once,
 *  as the menu's Merge did before. */
function mergeChild(worktreeId: string): void {
  if (!openMergePreviewOnScreen(worktreeId)) {
    void mergeIntoParent(worktreeId)
  }
}

function FinishItem({
  worktreeId,
  disabled
}: {
  worktreeId: string
  disabled: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const status = useOwnChildStatuses([worktreeId]).get(worktreeId)
  const parentName = useAppStoreFields(MERGE_PARENT_KEYS, (state) =>
    mergeParentName(state, worktreeId)
  )
  if (status?.finish === 'merge' || (!status?.finish && parentName)) {
    return (
      <DropdownMenuItem
        disabled={disabled}
        onSelect={() => mergeChild(worktreeId)}
        data-forca-merge-into-parent
      >
        <GitMerge className="size-3.5" />
        {t('fleet.chatWorktrees.mergeInto', 'Merge into {{name}}', { name: parentName ?? '' })}
      </DropdownMenuItem>
    )
  }
  if (!status?.finish) {
    return null
  }
  return (
    <DropdownMenuItem
      disabled={disabled || status.busy === true}
      onSelect={() => void runFinish(status, worktreeId)}
      data-forca-menu-finish={status.finish}
    >
      <GitMerge className="size-3.5" />
      {finishText(status, t, null)}
    </DropdownMenuItem>
  )
}

export function ChildMenuItems({
  model
}: {
  model: WorktreeContextMenuModel
}): React.JSX.Element | null {
  const t = useTranslate()
  const { worktree, isDeleting } = model
  const canBranch = useAppStoreFields(BRANCH_SOURCE_KEYS, (state) =>
    canBranchChatWorktree(state, worktree.id)
  )
  // A folder workspace only ever holds others; every other workspace can move under one.
  const canMove = !model.folderWorkspaceId && !worktree.isArchived
  if (!canBranch && !canMove && !model.hasParentLink) {
    return null
  }
  return (
    <>
      {canBranch ? (
        <DropdownMenuItem
          onSelect={() => startNewChild(worktree.id)}
          disabled={isDeleting}
          data-forca-menu-new-child
        >
          <GitBranchPlus className="size-3.5" />
          {t('fleet.childWorkspaces.menu.newChild', 'New child')}
        </DropdownMenuItem>
      ) : null}
      {model.hasParentLink ? <FinishItem worktreeId={worktree.id} disabled={isDeleting} /> : null}
      {canMove ? (
        <DropdownMenuItem
          onSelect={model.handleOpenParentPicker}
          disabled={isDeleting || (model.eligibleParentCount === 0 && !model.hasParentLink)}
          data-forca-menu-move-under
        >
          <FolderTree className="size-3.5" />
          {t('fleet.childWorkspaces.menu.moveUnder', 'Move under…')}
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuSeparator />
    </>
  )
}
