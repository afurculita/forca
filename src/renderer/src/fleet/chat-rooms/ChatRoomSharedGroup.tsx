import { useMemo } from 'react'
import { ChevronRight, SquareStack } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { liveTabTitle } from './chat-chips-model'
import { ChatRoomTreeRow, ROOM_TREE_ROW, roomTreeIndent } from './ChatRoomTreeRow'
import { roomRowDragProps, roomRowDropProps, useRoomRowDrag } from './room-row-drag-store'
import { shareTabWithAllRooms } from './shared-tab-actions'
import { useSharedSectionFolded, useSharedStripFold } from './shared-strip-fold-store'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/**
 * Forca fork (fleet/plans/room-tree.md, step 4): the tabs shared with every room, at the top of a
 * room's sidebar tree. The tab strip used to hold them. The header folds the group; dropping one of
 * the room's own rows on it shares that tab. Shows only with shared tabs, or while a row is dragged.
 */
export function ChatRoomSharedGroup({
  worktreeId,
  selected,
  onSelect
}: {
  worktreeId: string
  /** The tab selected in each pane on screen. */
  selected: ReadonlySet<string>
  onSelect: (tabId: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  // Folding is per workspace here: the same shared tabs show under every room.
  const foldKey = `sidebar:${worktreeId}`
  const folded = useSharedSectionFolded(foldKey)
  const dragIn = useRoomRowDrag(
    (s) => s.drag !== null && !s.drag.shared && s.drag.worktreeId === worktreeId
  )
  const list = useMemo(
    () => (tabs ?? []).filter((tab) => Object.hasOwn(shared, tab.id)),
    [shared, tabs]
  )
  if (list.length === 0 && !dragIn) {
    return null
  }
  const drop = roomRowDropProps(
    (drag) => !drag.shared && drag.worktreeId === worktreeId,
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
        style={{ paddingInlineStart: roomTreeIndent(0) }}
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
        : list.map((tab) => (
            <div key={tab.id} {...roomRowDragProps({ worktreeId, tabId: tab.id, shared: true })}>
              <ChatRoomTreeRow
                tab={tab}
                title={liveTabTitle(tab, pages)}
                depth={1}
                foldedCount={0}
                isNew={false}
                selected={selected.has(tab.id)}
                room
                onSelect={() => onSelect(tab.id)}
              />
            </div>
          ))}
    </div>
  )
}
