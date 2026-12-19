import { useEffect, useMemo } from 'react'
import { Network, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { TabIcon } from '../browser/sidebar-tabs/PageIcon'
import { liveTabTitle } from './chat-chips-model'
import { selectChatRoomTab } from './chat-room-actions'
import { roomTabSection, type ChatRoomView } from './chat-room-model'
import { useTabRunning } from './chat-room-status'
import { useChatRooms } from './chat-room-store'
import { KIND_ICONS } from './tab-kind-icons'
import {
  layoutRoomMap,
  roomMapItems,
  ROOM_MAP_BOX_HEIGHT,
  ROOM_MAP_BOX_WIDTH,
  type RoomMapBox
} from './room-map-model'
import { roomTree } from './room-tree-model'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'
import { useRoomRootTabId } from './use-room-root'
import { useTabChat } from '../tab-chat/tab-chat-store'

/**
 * Overlay part (fleet/plans/room-tree.md, step 7): the Map of the room on screen, when it is open.
 * It covers the room's chat and view; Esc, ✕ or a click on a box closes it.
 */
export function RoomMapLayer({ worktreeId }: { worktreeId: string }): React.JSX.Element | null {
  const open = useChatRooms((s) => s.mapFor === worktreeId)
  const view = useChatRoomView(worktreeId)
  useEffect(() => {
    // The room left the screen: its Map does not come back with the next room.
    if (open && !view) {
      useChatRooms.getState().setMapFor(null)
    }
  }, [open, view])
  return open && view ? <RoomMap view={view} /> : null
}

function closeMap(): void {
  useChatRooms.getState().setMapFor(null)
}

function RoomMap({ view }: { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  const { worktreeId } = view
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const rightActive = useAppStoreKey(
    'groupsByWorktree',
    (groups) => groups[worktreeId]?.find((group) => group.id === view.right)?.activeTabId ?? null
  )
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const sideOnly = useChatRooms((s) => s.sideOnly[worktreeId] ?? null)
  // A chat folded into the floating window ("Let it act") has no pane: its body anchor is the
  // window, so the Map covers the room's view side and the window shows the chat.
  const floating = useTabChat((s) => s.floating[view.chat] === true)
  const windowOpen = useTabChat((s) => s.collapsed[worktreeId] !== true)
  const rootTabId = useRoomRootTabId(worktreeId, view.chat)
  const byId = useMemo(() => new Map((tabs ?? []).map((tab) => [tab.id, tab])), [tabs])
  const layout = useMemo(() => {
    // Chats and room tabs themselves are not views of the room.
    const views = new Set(
      (tabs ?? []).filter((tab) => roomTabSection(tab.contentType) !== null).map((tab) => tab.id)
    )
    return layoutRoomMap(
      roomMapItems(view.chatTabId, roomTree(owners, view.chat, views), rootTabId)
    )
  }, [owners, rootTabId, tabs, view.chat, view.chatTabId])
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeMap()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  const chatShown = floating ? windowOpen : sideOnly !== 'view'
  const onScreen = new Set(
    [
      chatShown ? view.chatTabId : null,
      sideOnly === 'chat' && !floating ? null : rightActive
    ].filter((id): id is string => id !== null)
  )
  const first = tabGroupBodyAnchorName(sideOnly === 'view' || floating ? view.right : view.left)
  const last = tabGroupBodyAnchorName(sideOnly === 'chat' && !floating ? view.left : view.right)
  const style: React.CSSProperties = {
    position: 'absolute',
    left: `anchor(${first} left)`,
    top: `anchor(${first} top)`,
    bottom: `anchor(${first} bottom)`,
    right: `anchor(${last} right)`,
    zIndex: 50
  }
  const open = (box: RoomMapBox): void => {
    const rooms = useChatRooms.getState()
    if (box.kind === 'chat') {
      if (floating) {
        useTabChat.getState().setCollapsed(worktreeId, false)
      } else if (sideOnly === 'view') {
        rooms.setSideOnly(worktreeId, null)
      }
      useAppStore.getState().focusGroup(worktreeId, view.left)
    } else {
      if (sideOnly === 'chat') {
        rooms.setSideOnly(worktreeId, null)
      }
      selectChatRoomTab(worktreeId, view.chatTabId, box.id)
    }
    closeMap()
  }
  const count = layout.boxes.length - 1
  return (
    <div
      data-room-map={view.chat}
      role="dialog"
      aria-label={t('fleet.chatRooms.map.title', 'Room map')}
      style={style}
      className="flex flex-col bg-background/97 backdrop-blur"
    >
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-3 text-xs">
        <Network className="size-3.5 text-muted-foreground" />
        <span className="font-medium">{t('fleet.chatRooms.map.title', 'Room map')}</span>
        <span className="text-muted-foreground">
          {t('fleet.chatRooms.map.hint', '· {{count}} views · click any box to open it', {
            count
          })}
        </span>
        <span className="flex-1" />
        <button
          type="button"
          data-room-map-close=""
          aria-label={t('fleet.chatRooms.map.close', 'Close the map (Esc)')}
          onClick={closeMap}
          className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-auto">
        <div className="relative" style={{ width: layout.width, height: layout.height }}>
          <svg
            width={layout.width}
            height={layout.height}
            data-room-map-lines=""
            className="absolute inset-0 text-muted-foreground/50"
            aria-hidden
          >
            {layout.lines.map((line) => (
              <path key={line.key} d={line.d} fill="none" stroke="currentColor" />
            ))}
          </svg>
          {layout.boxes.map((box) => {
            const tab = byId.get(box.id)
            return tab ? (
              <MapBox
                key={box.id}
                box={box}
                tab={tab}
                title={liveTabTitle(tab, pages)}
                on={onScreen.has(box.id)}
                onOpen={() => open(box)}
              />
            ) : null
          })}
        </div>
      </div>
    </div>
  )
}

function MapBox({
  box,
  tab,
  title,
  on,
  onOpen
}: {
  box: RoomMapBox
  tab: Tab
  title: string
  on: boolean
  onOpen: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(tab)
  return (
    <button
      type="button"
      data-room-map-box={box.id}
      data-room-map-kind={box.kind}
      aria-current={on ? 'true' : undefined}
      title={title}
      onClick={onOpen}
      style={{ left: box.x, top: box.y, width: ROOM_MAP_BOX_WIDTH, height: ROOM_MAP_BOX_HEIGHT }}
      className={cn(
        'absolute flex items-center gap-1.5 rounded-md border bg-card px-2 text-xs whitespace-nowrap hover:border-foreground/40',
        on ? 'border-primary' : 'border-border'
      )}
    >
      <TabIcon
        worktreeId={tab.worktreeId}
        contentType={tab.contentType}
        entityId={tab.entityId}
        fallback={KIND_ICONS[tab.contentType]}
        className={cn('size-3.5 shrink-0', box.kind === 'chat' && 'text-primary')}
      />
      <span className="min-w-0 flex-1 truncate text-start">{title}</span>
      {running ? (
        <span
          aria-label={t('fleet.chatRooms.running', 'Still running')}
          className="size-1.5 shrink-0 rounded-full bg-primary"
        />
      ) : null}
    </button>
  )
}
