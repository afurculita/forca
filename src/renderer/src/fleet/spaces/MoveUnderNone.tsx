// Forca fork: "None" at the top of the Move under… picker takes a workspace out from under its
// parent (fleet/plans/child-workspaces.md, step 6). It replaces the menu's "Remove from Parent".
import { useAppStore } from '@/store'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { unnestWorktrees } from '@/components/sidebar/workspace-actions/parenting/worktree-unnest'
import { hasWorktreeParentLink } from '@/components/sidebar/workspace-actions/context-menu/worktree-context-menu-policy'
import type { Worktree } from '../../../../shared/worktree/types'

const LINK_KEYS = [
  'worktreeLineageById',
  'workspaceLineageByChildKey',
  'crossStoreLineageByStoreKey'
] as const

export function MoveUnderNone({
  child,
  onDone
}: {
  child: Worktree
  onDone: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const linked = useAppStoreFields(LINK_KEYS, (state) =>
    hasWorktreeParentLink(
      child,
      state.worktreeLineageById,
      state.workspaceLineageByChildKey,
      state.crossStoreLineageByStoreKey
    )
  )
  if (!linked) {
    return null
  }
  return (
    <button
      type="button"
      data-forca-move-under-none
      className="flex w-full shrink-0 items-baseline gap-2 border-b border-border px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:outline-none"
      onClick={() => {
        onDone()
        void unnestWorktrees([child], useAppStore.getState().updateWorktreeLineage)
      }}
    >
      <span>{t('fleet.childWorkspaces.menu.none', 'None')}</span>
      <span className="text-xs text-muted-foreground">
        {t('fleet.childWorkspaces.menu.noneHint', 'Top level, under no workspace')}
      </span>
    </button>
  )
}

/** The picker's words, without "worktree". */
export function moveUnderLabels(t: ReturnType<typeof useTranslate>) {
  return {
    title: t('fleet.childWorkspaces.menu.moveTitle', 'Move <name>{{name}}</name> under…'),
    search: t('fleet.childWorkspaces.menu.moveSearch', 'Search workspaces…'),
    empty: t('fleet.childWorkspaces.menu.moveEmpty', 'No workspace it can move under.')
  }
}
