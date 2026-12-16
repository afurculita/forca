import { Pin, PinOff } from 'lucide-react'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { findTabAndWorktree } from '@/store/slices/tabs/tab-group-state'
import { useSpaces } from '../../spaces/spaces-store'
import { useSpaceRecords } from '../../spaces/space-records-store'
import { spaceOfWorktree } from '../../spaces/space-data'
import { homeWorktreeId } from '../../spaces/space-home'
import { useSpaceTabPins } from './space-tab-pins-store'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'

/**
 * Tab right-click, any kind of tab: pin it as a space tab. It stays in its workspace, lists under
 * Tabs in the sidebar, and shows in the side pane from the space's other workspaces; it leaves the
 * chat that opened it, if any. The space
 * folder's own tabs are space tabs already, so they get no item. The sidebar chat row's menu is a
 * dropdown, so it passes menuKind 'dropdown'.
 */
export function SpaceTabPinMenuItem({
  unifiedTabId,
  menuKind = 'context'
}: {
  unifiedTabId: string
  menuKind?: 'context' | 'dropdown'
}): React.JSX.Element | null {
  const Item = menuKind === 'context' ? ContextMenuItem : DropdownMenuItem
  const on = useSpaces((state) => state.on)
  const records = useSpaceRecords((state) => state.records)
  const worktreeId = useAppStoreKey(
    'unifiedTabsByWorktree',
    (tabs) => findTabAndWorktree(tabs, unifiedTabId)?.worktreeId ?? null
  )
  // The menu mounts each time it opens, so a read at render time is fresh enough.
  const state = useAppStore.getState()
  const space = on ? spaceOfWorktree(state, worktreeId) : null
  const isHome = space ? homeWorktreeId(state, space, records) === worktreeId : false
  const pinnedIn = useSpaceTabPins((state) => {
    for (const [id, list] of Object.entries(state.pins)) {
      if (list.some((pin) => pin.worktreeId === worktreeId && pin.tabId === unifiedTabId)) {
        return id
      }
    }
    return null
  })
  if (!space || !worktreeId || isHome) {
    return null
  }
  const ref = { worktreeId, tabId: unifiedTabId }
  return pinnedIn ? (
    <Item data-forca-space-tab-unpin onSelect={() => useSpaceTabPins.getState().unpin(ref)}>
      <PinOff className="size-3.5 shrink-0" />
      Remove from space tabs
    </Item>
  ) : (
    <Item
      data-forca-space-tab-pin
      onSelect={() => {
        // A space tab belongs to the space, so it leaves the chat that opened it.
        useSpaceTabPins.getState().pin(space, ref)
        useChatTabOwners.getState().release(worktreeId, unifiedTabId)
      }}
    >
      <Pin className="size-3.5 shrink-0" />
      Make it a space tab
    </Item>
  )
}
