import { ContextMenuItem } from '@/components/ui/context-menu'
import { useAppStore } from '@/store'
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
  const found = useAppStore((state) =>
    findTabAndWorktree(state.unifiedTabsByWorktree, unifiedTabId)
  )
  const isSplit = useAppStore((state) =>
    found ? (state.groupsByWorktree[found.worktreeId]?.length ?? 0) > 1 : false
  )
  const allowed = usePaneTabKinds((state) => state.allowedByGroupId[groupId] ?? null)
  const setAllowed = usePaneTabKinds((state) => state.setAllowed)
  if (!found || !isSplit) {
    return null
  }
  const kind = paneTabKindOf(found.tab.contentType, found.tab.viewMode)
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
