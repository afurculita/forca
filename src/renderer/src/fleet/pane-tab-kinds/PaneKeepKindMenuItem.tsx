import { ContextMenuItem } from '@/components/ui/context-menu'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { findTabAndWorktree } from '@/store/slices/tabs/tab-group-state'
import { PANE_TAB_KIND_LABELS, paneTabKindOf, usePaneTabKinds } from './pane-tab-kinds'
import { KIND_ICONS } from './PaneAllowedTabsMenu'

/** Tab right-click: one click makes this pane the home of the tab's kind (new chats, terminals… open here). */
export function PaneKeepKindMenuItem({
  unifiedTabId,
  groupId
}: {
  unifiedTabId: string
  groupId: string
}): React.JSX.Element | null {
  // Why: selectors must return stable values. findTabAndWorktree builds a new
  // object on every call, which made the store re-render forever (React #185)
  // the moment the tab menu opened. Read plain strings instead.
  const worktreeId = useAppStoreKey(
    'unifiedTabsByWorktree',
    (byWorktree) => findTabAndWorktree(byWorktree, unifiedTabId)?.worktreeId ?? null
  )
  const kind = useAppStoreKey('unifiedTabsByWorktree', (byWorktree) => {
    const found = findTabAndWorktree(byWorktree, unifiedTabId)
    return found ? paneTabKindOf(found.tab.contentType, found.tab.viewMode) : null
  })
  const isSplit = useAppStoreKey('groupsByWorktree', (groupsByWorktree) =>
    worktreeId ? (groupsByWorktree[worktreeId]?.length ?? 0) > 1 : false
  )
  const allowed = usePaneTabKinds((state) => state.allowedByGroupId[groupId] ?? null)
  const setAllowed = usePaneTabKinds((state) => state.setAllowed)
  if (!kind || !isSplit) {
    return null
  }
  const keeps = allowed?.includes(kind) ?? false
  const Icon = KIND_ICONS[kind]
  const name = PANE_TAB_KIND_LABELS[kind].many.toLowerCase()
  return (
    <ContextMenuItem
      onSelect={() =>
        setAllowed(
          groupId,
          keeps ? (allowed ?? []).filter((entry) => entry !== kind) : [...(allowed ?? []), kind]
        )
      }
    >
      <Icon className="size-3.5 shrink-0" />
      {keeps ? `Stop keeping ${name} in this pane` : `Keep ${name} in this pane`}
    </ContextMenuItem>
  )
}
