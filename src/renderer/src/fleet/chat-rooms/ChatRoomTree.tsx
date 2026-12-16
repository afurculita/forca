import { useMemo, useState } from 'react'
import { ChevronRight, Moon } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import { liveTabTitle } from './chat-chips-model'
import { selectChatRoomTab } from './chat-room-actions'
import { ROOM_TAB_SECTIONS, roomTabSection } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useTabRunning } from './chat-room-status'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'
import { useRoomSectionLabels } from './use-room-section-labels'
import { KIND_ICONS } from './ChatTabChip'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'
import { useTabAsleep } from '../spaces/use-tab-asleep'
import { TabRowMenu, menuAtPointer, type TabRowMenuAt } from '../browser/sidebar-tabs/TabRowMenu'
import { TabIcon } from '../browser/sidebar-tabs/PageIcon'
import { LeftOpenMark } from '../browser/sidebar-tabs/LeftOpenMark'
import { tabLastSeen } from '../browser/sidebar-tabs/left-open'
import '../browser/sidebar-tabs/active-glass.css'

const ROW = cn(
  'flex h-6 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
  ROOM_FOCUS_RING
)

/**
 * The chat tab behind a sidebar agent row. A terminal's pane key is `<tab id>:<leaf id>`; a native
 * chat's names its conversation, not its tab (chat-pane-address.ts), so it is matched by session.
 */
export function useChatTabForPane(worktreeId: string, paneKey: string): Tab | null {
  const tabId = paneKey.split(':')[0] ?? ''
  const sessionId = chatPaneKeySessionId(paneKey)
  return useAppStoreKey(
    'unifiedTabsByWorktree',
    (tabsByWorktree) =>
      tabsByWorktree[worktreeId]?.find((tab) =>
        sessionId !== null
          ? tab.contentType === 'agent-session' && tab.entityId === sessionId
          : tab.id === tabId || (tab.contentType === 'terminal' && tab.entityId === tabId)
      ) ?? null
  )
}

/**
 * Sidebar seam: under a chat's row, the tabs it opened, grouped into Pages, Terminals, Changes and
 * Files. A room and a plain chat both list them, so a page opened from any chat shows under it.
 * Draws nothing for a chat with no tabs yet.
 */
export function ChatRoomTree({
  worktreeId,
  paneKey
}: {
  worktreeId: string
  paneKey: string
}): React.JSX.Element | null {
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const room = useChatRooms((s) => (chat ? s.rooms[chat]?.on === true : false))
  const open = useChatRooms((s) => (chat ? s.rooms[chat]?.treeOpen !== false : true))
  return chatTab && chat ? (
    <ChatRoomTreeBody worktreeId={worktreeId} chatTab={chatTab} room={room} open={open} />
  ) : null
}

/** A plain chat's tab, shown where it is; a room's tab goes through the room. */
function showChatTab(worktreeId: string, chatTabId: string, tabId: string, room: boolean): void {
  if (room) {
    selectChatRoomTab(worktreeId, chatTabId, tabId)
    return
  }
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  useAppStore.getState().activateTab(tabId, { worktreeId })
}

function ChatRoomTreeBody({
  worktreeId,
  chatTab,
  room,
  open
}: {
  worktreeId: string
  chatTab: Tab
  room: boolean
  open: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const labels = useRoomSectionLabels()
  const chat = chatKeyForTab(chatTab)
  const ownedIds = useChatOpenTabIds(worktreeId, chat)
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const view = useChatRoomView(worktreeId)
  const onScreen = view?.chatTabId === chatTab.id
  // A room's: the tab on its right side. A plain chat's: the tab in the focused pane.
  const selected = useAppStoreFields(
    ['activeWorktreeId', 'activeGroupIdByWorktree', 'groupsByWorktree'],
    (state) => {
      if (state.activeWorktreeId !== worktreeId || (room && !onScreen)) {
        return null
      }
      const groupId = room && view ? view.right : state.activeGroupIdByWorktree[worktreeId]
      return (
        state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ??
        null
      )
    }
  )
  const owned = useMemo(
    () =>
      ownedIds.flatMap((id) => {
        const tab = tabs?.find((entry) => entry.id === id)
        return tab ? [tab] : []
      }),
    [ownedIds, tabs]
  )
  const toggle = (): void => {
    if (chat) {
      useChatRooms.getState().setTreeOpen(chat, !open)
    }
  }
  // A room with no tabs has nothing to list, so the sidebar shows no "Room · 0 tabs" line.
  if (owned.length === 0) {
    return null
  }
  return (
    <div data-chat-room-tree={chat ?? ''} className="ms-5 mt-0.5 mb-1 flex flex-col">
      <button type="button" aria-expanded={open} onClick={toggle} className={ROW}>
        <ChevronRight
          aria-hidden
          className={cn('size-3 shrink-0 transition-transform', open && 'rotate-90')}
        />
        <span className="truncate">
          {room
            ? t('fleet.chatRooms.tree.summary', 'Room · {{count}} tabs', {
                count: owned.length,
                defaultValue_one: 'Room · {{count}} tab'
              })
            : t('fleet.chatRooms.tree.plainSummary', '{{count}} tabs', {
                count: owned.length,
                defaultValue_one: '{{count}} tab'
              })}
        </span>
      </button>
      {open ? (
        <div role="group" className="flex flex-col">
          {ROOM_TAB_SECTIONS.map((section) => {
            const group = owned.filter((tab) => roomTabSection(tab.contentType) === section)
            return group.length === 0 ? null : (
              <div key={section} className="flex flex-col">
                <div className="ms-1.5 mt-1 text-3xs font-semibold tracking-wider text-muted-foreground/80 uppercase">
                  {labels[section]}
                </div>
                {group.map((tab) => (
                  <TreeRow
                    key={tab.id}
                    tab={tab}
                    title={liveTabTitle(tab, pages)}
                    selected={tab.id === selected}
                    onSelect={() => showChatTab(worktreeId, chatTab.id, tab.id, room)}
                  />
                ))}
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function TreeRow({
  tab,
  title,
  selected,
  onSelect
}: {
  tab: Tab
  title: string
  selected: boolean
  onSelect: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(tab)
  const asleep = useTabAsleep(tab)
  const [menuAt, setMenuAt] = useState<TabRowMenuAt | null>(null)
  const Icon = KIND_ICONS[tab.contentType]
  return (
    <div
      className="group relative flex min-w-0 items-center"
      onContextMenu={(event) => setMenuAt(menuAtPointer(event))}
    >
      <button
        type="button"
        data-chat-room-tree-row={tab.id}
        aria-current={selected ? 'true' : undefined}
        data-forca-active-glass={selected}
        onClick={onSelect}
        className={cn(ROW, 'ps-3 pe-7')}
      >
        <TabIcon
          worktreeId={tab.worktreeId}
          contentType={tab.contentType}
          entityId={tab.entityId}
          fallback={Icon}
          className="size-3.5"
        />
        <span className={cn('min-w-0 flex-1 truncate', asleep && 'opacity-60')}>{title}</span>
        <LeftOpenMark
          lastSeen={tabLastSeen(tab)}
          pageId={tab.contentType === 'browser' ? tab.entityId : null}
        />
        {asleep ? (
          <Moon
            data-chat-room-tree-asleep
            aria-label={t('fleet.spaces.asleep', 'Asleep')}
            className="size-3 shrink-0 opacity-60"
          />
        ) : null}
        {running ? (
          <span
            aria-label={t('fleet.chatRooms.running', 'Still running')}
            className="size-1.5 shrink-0 rounded-full bg-primary"
          />
        ) : null}
      </button>
      <div className="absolute end-0.5">
        <TabRowMenu
          worktreeId={tab.worktreeId}
          tabId={tab.id}
          inChat
          at={menuAt}
          onAtChange={setMenuAt}
        />
      </div>
    </div>
  )
}
