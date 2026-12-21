import { useMemo } from 'react'
import { ChevronRight, SquareStack } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { liveTabTitle } from './chat-chips-model'
import { ChatRoomTreeRow, ROOM_ROW_INDENT, ROOM_TREE_ROW } from './ChatRoomTreeRow'
import { roomRowDragProps, roomRowDropProps, useRoomRowDrag } from './room-row-drag-store'
import { shareTabWithAllRooms } from './shared-tab-actions'
import { useSharedSectionFolded, useSharedStripFold } from './shared-strip-fold-store'
import { sharedGroupTakesRow } from './shared-tabs-model'
import type { SidebarRow } from './sidebar-model'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/**
 * Forca fork (fleet/plans/room-tree.md, step 4): the tabs shared with every room, at the top of a
 * room's sidebar tree. The tab strip used to hold them. The header folds the group; dropping one of
 * the room's own rows on it shares that tab. Shows only with shared tabs, or while one of the room's
 * own rows is dragged.
 */
export function ChatRoomSharedGroup({
  worktreeId,
  chat,
  chatTabId,
  rows,
  onSelect
}: {
  worktreeId: string
  /** The room this group sits in: only its own rows can be dropped here. */
  chat: ChatKey
  /** The chat's tab: a row's "+" opens in this room. */
  chatTabId: string
  /** The shared tabs' rows, from the sidebar model. */
  rows: readonly SidebarRow[]
  onSelect: (tabId: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  // Folding is per workspace here: the same shared tabs show under every room.
  const foldKey = `sidebar:${worktreeId}`
  const folded = useSharedSectionFolded(foldKey)
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  // Only this room's own rows: a row from Tabs or another room on its way to a chat's row once
  // landed here and was shared with every room.
  const dragIn = useRoomRowDrag(
    (s) => s.drag !== null && sharedGroupTakesRow(s.drag, worktreeId, chat, links)
  )
  const list = useMemo(
    () =>
      rows.flatMap((row) => {
        const tab = tabs?.find((entry) => entry.id === row.tabId)
        return tab ? [{ tab, on: row.on }] : []
      }),
    [rows, tabs]
  )
  if (list.length === 0 && !dragIn) {
    return null
  }
  const drop = roomRowDropProps(
    (drag) =>
      sharedGroupTakesRow(
        drag,
        worktreeId,
        chat,
        workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links
      ),
    (drag) => shareTabWithAllRooms(worktreeId, drag.tabId)
  )
  return (
    <div
      data-room-shared-group=""
      data-drag-active={dragIn ? '' : undefined}
      className={cn(
        'mb-0.5 flex flex-col rounded-md',
        dragIn && 'outline-1 outline-ring/60 outline-dashed'
      )}
      {...drop}
    >
      <button
        type="button"
        data-room-shared-group-head=""
        aria-expanded={!folded}
        onClick={() => useSharedStripFold.getState().toggle(foldKey)}
        className={ROOM_TREE_ROW}
        style={{ paddingInlineStart: ROOM_ROW_INDENT }}
      >
        <SquareStack aria-hidden className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          {dragIn
            ? t('fleet.chatRooms.shared.dropHint', 'Drop to share')
            : t('fleet.chatRooms.shared.group', 'Shared with all rooms')}
        </span>
        <span className="shrink-0 text-[10.5px]">{list.length}</span>
        <ChevronRight
          aria-hidden
          className={cn('size-3 shrink-0 transition-transform', !folded && 'rotate-90')}
        />
      </button>
      {folded
        ? null
        : list.map(({ tab, on }) => (
            <div key={tab.id} {...roomRowDragProps({ worktreeId, tabId: tab.id, shared: true })}>
              <ChatRoomTreeRow
                tab={tab}
                title={liveTabTitle(tab, pages)}
                inGroup
                isNew={false}
                selected={on}
                room
                chatTabId={chatTabId}
                onSelect={() => onSelect(tab.id)}
              />
            </div>
          ))}
    </div>
  )
}
