import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { cn } from '@/lib/class-names'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatTabForPane } from '../no-tab-strip/sidebar-tab-order'
import { liveTabTitle } from './chat-chips-model'
import { useRoomTabAiTitles } from '../tab-titles/use-room-tab-ai-titles'
import { selectChatRoomTab } from './chat-room-actions'
import { roomTabSection } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import type { ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView, useRoomRightPanes } from './use-chat-room-view'
import { useRoomTreeRows } from './use-room-tree-rows'
import { useRoomRootTabId } from './use-room-root'
import { ChatRoomSharedGroup } from './ChatRoomSharedGroup'
import { roomRowAltClick } from './outside-splits'
import { cueSplitPartForRow } from './split-part-cue'
import { roomRowDragProps, roomRowDropProps } from './room-row-drag-store'
import { giveSharedTabToRoom } from './shared-tab-actions'
import { moveBranchToNewRoom } from './room-branch-actions'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { ChatRoomTreeRow, roomTreeIndent } from './ChatRoomTreeRow'
import { StartBoxLandingRow } from '../start-box/StartBoxLandingRow'
import { useStartBoxLanding } from '../start-box/use-start-box-landing'
import '../browser/sidebar-tabs/active-glass.css'

/**
 * The chat tab behind a sidebar agent row. A terminal's pane key is `<tab id>:<leaf id>`; a native
 * chat's names its conversation, not its tab (chat-pane-address.ts), so it is matched by session.
 */
export function useChatTabForPane(worktreeId: string, paneKey: string): Tab | null {
  return useAppStoreKey('unifiedTabsByWorktree', (tabsByWorktree) =>
    chatTabForPane(tabsByWorktree[worktreeId] ?? [], paneKey)
  )
}

/**
 * Sidebar seam: under a chat's row, the views it opened, flat and in the same order as the room's
 * tab rows (fleet/plans/simple-screens.md, "Inside a room"). With more than one pane on the room's
 * right side, the rows group by pane with a thin line between, no labels. Nothing folds. A room and a plain chat both list them, with no "Room · N tabs" line above: rows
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
  // A row of a room in the split on screen: the split stays and the room's card gets the cue.
  cueSplitPartForRow(worktreeId, tabId)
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
  const ownedIds = useChatOpenTabIds(worktreeId, chat)
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const view = useChatRoomView(worktreeId)
  const onScreen = view?.chatTabId === chatTab.id
  const rightPanes = useRoomRightPanes(worktreeId, onScreen ? view : null)
  // A room on screen: the tab selected in each of its right-side panes, one per pane. A plain
  // chat: the tab in the focused pane. Joined, so the answer compares by value.
  const selectedKey = useAppStoreFields(
    ['activeWorktreeId', 'activeGroupIdByWorktree', 'groupsByWorktree'],
    (state) => {
      if (state.activeWorktreeId !== worktreeId || (room && !onScreen)) {
        return ''
      }
      const paneIds = room ? rightPanes : [state.activeGroupIdByWorktree[worktreeId]]
      return (state.groupsByWorktree[worktreeId] ?? [])
        .filter((group) => paneIds.includes(group.id))
        .map((group) => group.activeTabId ?? '')
        .filter(Boolean)
        .join('\n')
    }
  )
  const selectedIds = useMemo(() => new Set(selectedKey.split('\n').filter(Boolean)), [selectedKey])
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
  const tree = useRoomTreeRows(worktreeId, listed)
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
  // Every row drags: into a pane, onto another chat's row or onto Tabs (FOR-450).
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
          <ChatRoomSharedGroup worktreeId={worktreeId} selected={selectedIds} onSelect={show} />
        ) : null}
        {tree.panes.map((paneIds, index) => (
          <div
            key={paneIds[0]}
            data-chat-room-tree-pane={index}
            className={cn('flex flex-col', index > 0 && 'mt-1 border-t border-border/60 pt-1')}
          >
            {paneIds.map((id) => {
              const tab = byId.get(id)
              return tab ? (
                <div
                  key={tab.id}
                  {...roomRowDragProps({ worktreeId, tabId: tab.id, shared: false })}
                  // ⌥-click: "Show too" (its own part) for the room on screen, else "Beside".
                  onClickCapture={(event) =>
                    roomRowAltClick(event, worktreeId, chatTab.id, tab.id, room ? chat : null)
                  }
                >
                  <ChatRoomTreeRow
                    tab={tab}
                    title={aiTitles[tab.id] ?? liveTabTitle(tab, pages)}
                    fullTitle={liveTabTitle(tab, pages)}
                    depth={0}
                    foldedCount={0}
                    isNew={tree.newIds.has(tab.id)}
                    selected={selectedIds.has(tab.id)}
                    room={room}
                    onSelect={() => show(tab.id)}
                    onMoveOut={
                      room ? () => moveBranchToNewRoom(worktreeId, chat, tab.id) : undefined
                    }
                  />
                </div>
              ) : null
            })}
          </div>
        ))}
        {/* New tabs join the end, so the Start box's landing row sits last. */}
        {landing &&
        !landing.newRoom &&
        (landing.parentTabId === chatTab.id || byId.has(landing.parentTabId)) ? (
          <StartBoxLandingRow indent={roomTreeIndent(0)} newRoom={false} />
        ) : null}
      </div>
    </div>
  )
}
