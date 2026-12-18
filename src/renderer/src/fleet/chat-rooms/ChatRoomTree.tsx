import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import { liveTabTitle } from './chat-chips-model'
import { useRoomTabAiTitles } from '../tab-titles/use-room-tab-ai-titles'
import { selectChatRoomTab } from './chat-room-actions'
import { roomTabSection } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import type { ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'
import { useRoomTreeRows } from './use-room-tree-rows'
import { useRoomRootTabId } from './use-room-root'
import { ChatRoomSharedGroup } from './ChatRoomSharedGroup'
import { roomRowDragProps, roomRowDropProps } from './room-row-drag-store'
import { giveSharedTabToRoom } from './shared-tab-actions'
import { moveBranchToNewRoom } from './room-branch-actions'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { ChatRoomTreeRow, ROOM_TREE_ROW, roomTreeIndent } from './ChatRoomTreeRow'
import { StartBoxLandingRow } from '../start-box/StartBoxLandingRow'
import { useStartBoxLanding } from '../start-box/use-start-box-landing'
import { useSidebarOnlyTabs } from '../no-tab-strip/use-sidebar-only-tabs'
import '../browser/sidebar-tabs/active-glass.css'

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
 * Sidebar seam: under a chat's row, the views it opened, as a tree: each view sits under the view
 * it was opened from (fleet/plans/room-tree.md). Only the path to what is on screen is open; the
 * rest folds. A room and a plain chat both list them, with no "Room · N tabs" line above: rows
 * under a chat already say they belong to it. The room header and its shortcut fold the list.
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
    <ChatRoomTreeBody
      worktreeId={worktreeId}
      chatTab={chatTab}
      chat={chat}
      room={room}
      open={open}
    />
  ) : null
}

/** A plain chat's tab, shown where it is; a room's tab goes through the room. */
function showChatTab(worktreeId: string, chatTabId: string, tabId: string, room: boolean): void {
  if (room) {
    // A hidden view comes back when the person picks one.
    if (useChatRooms.getState().sideOnly[worktreeId] === 'chat') {
      useChatRooms.getState().setSideOnly(worktreeId, null)
    }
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
  chat,
  room,
  open
}: {
  worktreeId: string
  chatTab: Tab
  chat: ChatKey
  room: boolean
  open: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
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
  // The view the room started from is its top row, above the chat (ChatRoomRootRow).
  const rootTabId = useRoomRootTabId(worktreeId, chat)
  // Chats and room tabs themselves are not views of this room.
  const listed = useMemo(
    () => owned.filter((tab) => roomTabSection(tab.contentType) !== null && tab.id !== rootTabId),
    [owned, rootTabId]
  )
  const tree = useRoomTreeRows(worktreeId, chat, listed, selected)
  const byId = useMemo(() => new Map(listed.map((tab) => [tab.id, tab])), [listed])
  // Forca fork: short AI names; the tab's own title stays on hover.
  const aiTitles = useRoomTabAiTitles(worktreeId, listed, pages, (tab) => liveTabTitle(tab, pages))
  // A room also lists the workspace's shared tabs (they used to sit in its tab strip).
  const sharedCount = useChatTabOwners((s) =>
    room ? Object.keys(workspaceOwners(s.byWorkspace, worktreeId).shared).length : 0
  )
  // Forca fork: while the Start box is open, a dashed row shows where its new view lands.
  const landing = useStartBoxLanding(worktreeId)
  const show = (tabId: string): void => showChatTab(worktreeId, chatTab.id, tabId, room)
  // No tab strip: a plain chat's rows drag into panes too (no-tab-strip.md, step 3).
  const sidebarOnly = useSidebarOnlyTabs(worktreeId)
  // A shared row dropped on the room's own rows is given to this room.
  const giveDrop = roomRowDropProps(
    (drag) => room && drag.shared && drag.worktreeId === worktreeId,
    (drag) => giveSharedTabToRoom(worktreeId, drag.tabId, chat)
  )
  // A chat with no tabs has nothing to list. Rows under a chat are its room, so no summary line.
  if (!open || (owned.length === 0 && sharedCount === 0)) {
    return null
  }
  return (
    <div data-chat-room-tree={chat} className="ms-5 mt-0.5 mb-1 flex flex-col">
      <div role="group" className="flex flex-col" {...giveDrop}>
        {room ? (
          <ChatRoomSharedGroup worktreeId={worktreeId} selected={selected} onSelect={show} />
        ) : null}
        {landing && !landing.newRoom && landing.parentTabId === chatTab.id ? (
          <StartBoxLandingRow indent={roomTreeIndent(0)} newRoom={false} />
        ) : null}
        {tree.rows.map((row) => {
          if (row.kind === 'more') {
            return (
              <button
                key={`more:${row.level}`}
                type="button"
                data-chat-room-tree-more={row.count}
                onClick={() => tree.openLevel(row.level)}
                className={cn(ROOM_TREE_ROW, 'text-muted-foreground/80')}
                style={{ paddingInlineStart: roomTreeIndent(row.depth) + 20 }}
              >
                {t('fleet.chatRooms.tree.more', '{{n}} more…', { n: row.count })}
              </button>
            )
          }
          const tab = byId.get(row.tabId)
          return tab ? (
            <div
              key={tab.id}
              {...(room || sidebarOnly
                ? roomRowDragProps({ worktreeId, tabId: tab.id, shared: false })
                : {})}
            >
              <ChatRoomTreeRow
                tab={tab}
                title={aiTitles[tab.id] ?? liveTabTitle(tab, pages)}
                fullTitle={liveTabTitle(tab, pages)}
                depth={row.depth}
                foldedCount={row.foldedCount}
                isNew={tree.newIds.has(tab.id)}
                selected={tab.id === selected}
                room={room}
                onSelect={() => show(tab.id)}
                onMoveOut={room ? () => moveBranchToNewRoom(worktreeId, chat, tab.id) : undefined}
              />
              {landing && !landing.newRoom && landing.parentTabId === tab.id ? (
                <StartBoxLandingRow indent={roomTreeIndent(row.depth + 1)} newRoom={false} />
              ) : null}
            </div>
          ) : null
        })}
      </div>
    </div>
  )
}
