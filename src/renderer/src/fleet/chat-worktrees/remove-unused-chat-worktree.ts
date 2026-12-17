// Forca fork: after a chat moves back to its parent, remove its worktree if nothing was done in it
// (fleet/plans/chat-worktrees.md, moving back).
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { translate } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { toWorktreeRemovalTarget } from '../../../../shared/worktree/removal/removal'
import type { MergeParent } from './merge-into-parent-action'

// The closed chat's tab leaves the store once its session has ended.
const TABS_GONE_WAIT_MS = 8_000

/** Resolves true once the worktree has no tabs, false after the wait. */
function whenNoTabs(worktreeId: string): Promise<boolean> {
  const empty = (): boolean =>
    (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).length === 0
  if (empty()) {
    return Promise.resolve(true)
  }
  return new Promise((resolve) => {
    const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
      if (empty()) {
        finish(true)
      }
    })
    const timer = setTimeout(() => finish(false), TABS_GONE_WAIT_MS)
    const finish = (value: boolean): void => {
      stop()
      clearTimeout(timer)
      resolve(value)
    }
  })
}

async function isPristine(parent: MergeParent): Promise<boolean> {
  const answer = await callRuntimeRpc<{ pristine: boolean }>(
    runtimeTargetForOwnerEnvironment(null),
    'fleetWorktreeMerge.isPristine',
    { childPath: parent.childPath, parentPath: parent.parentPath },
    { timeoutMs: 30_000 }
  ).catch(() => ({ pristine: false }))
  return answer.pristine
}

/** Removes the worktree when it has no tabs, no nested workspaces, no edits and no commits its
 *  parent lacks. Otherwise it stays, and a toast says so. */
export async function removeIfUnused(worktreeId: string, parent: MergeParent): Promise<void> {
  const name = useAppStore.getState().getKnownWorktreeById(worktreeId)?.displayName ?? ''
  const keep = (): void => {
    toast.message(
      translate(
        'fleet.chatWorktrees.worktreeKept',
        'The worktree {{name}} stays: something was done in it. Remove it from the sidebar when you are done.',
        { name }
      )
    )
  }
  const noTabs = await whenNoTabs(worktreeId)
  const state = useAppStore.getState()
  const hasChildren = Object.values(state.worktreeLineageById).some(
    (lineage) => lineage.parentWorktreeId === worktreeId
  )
  const worktree = state.getKnownWorktreeById(worktreeId)
  if (!noTabs || hasChildren || !worktree || !(await isPristine(parent))) {
    keep()
    return
  }
  // Not forced: git itself refuses a worktree with edits.
  const removed = await state
    .removeWorktree(toWorktreeRemovalTarget(worktree), false, {
      suppressPreservedBranchToast: true
    })
    .catch(() => ({ ok: false as const, error: '' }))
  if (!removed.ok) {
    keep()
  }
}
