import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { liveTabTitle } from './chat-chips-model'
import { useRoomTabAiTitles } from '../tab-titles/use-room-tab-ai-titles'
import { chatTabForPane, type SidebarChat } from './sidebar-model'
import { useSidebarChat } from './use-sidebar-model'
import { ChatRoomSharedGroup } from './ChatRoomSharedGroup'
import { roomRowAltClick } from './outside-splits'
import { showTab } from './room-show'
import { roomRowDragProps, roomRowDropProps } from './room-row-drag-store'
import { giveSharedTabToRoom } from './shared-tab-actions'
import { ChatRoomTreeRow, ROOM_ROW_INDENT } from './ChatRoomTreeRow'
import { ChatRoomPartBreak } from './ChatRoomPartBreak'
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
 * tab rows (fleet/plans/simple-screens.md, "Inside a room"), as the sidebar model lists them
 * (sidebar-model.ts). With more than one part on the room's right side, the rows group by part
 * with a labeled break. Nothing folds but the whole list (the room header and its shortcut). Rows
 * under a chat already say they belong to it, so no summary line. Draws nothing for a chat with no
 * tabs yet.
 */
export function ChatRoomTree({
  worktreeId,
  paneKey
}: {
  worktreeId: string
  paneKey: string
}): React.JSX.Element | null {
  const entry = useSidebarChat(worktreeId, paneKey)
  return entry ? <ChatRoomTreeBody worktreeId={worktreeId} entry={entry} /> : null
}

function ChatRoomTreeBody({
  worktreeId,
  entry
}: {
  worktreeId: string
  entry: SidebarChat
}): React.JSX.Element | null {
  const { chat, chatTabId, room } = entry
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const byId = useMemo(() => new Map((tabs ?? []).map((tab) => [tab.id, tab])), [tabs])
  const listed = useMemo(
    () =>
      entry.parts.flat().flatMap((row) => {
        const tab = byId.get(row.tabId)
        return tab ? [tab] : []
      }),
    [entry, byId]
  )
  // Forca fork: short AI names; the tab's own title stays on hover.
  const aiTitles = useRoomTabAiTitles(worktreeId, listed, pages, (tab) => liveTabTitle(tab, pages))
  // Forca fork: while the Start box is open, a dashed row shows where its new view lands.
  const landing = useStartBoxLanding(worktreeId)
  const aimed =
    landing !== null &&
    !landing.newRoom &&
    (landing.parentTabId === chatTabId || listed.some((tab) => tab.id === landing.parentTabId))
  // A row shows its tab where it lives (rooms-simplify.md rule 7).
  const show = (tabId: string): void => {
    showTab(worktreeId, tabId)
  }
  // Every row drags: into a pane, onto another chat's row or onto Tabs (FOR-450).
  // A shared row dropped on the room's own rows is given to this room.
  const giveDrop = roomRowDropProps(
    (drag) => room && drag.shared && drag.worktreeId === worktreeId,
    (drag) => giveSharedTabToRoom(worktreeId, drag.tabId, chat)
  )
  const empty = entry.parts.length === 0 && entry.shared.length === 0 && !entry.root
  if (!entry.open || (empty && !aimed)) {
    return null
  }
  return (
    <div data-chat-room-tree={chat} className="ms-5 mt-0.5 mb-1 flex flex-col">
      <div role="group" className="flex flex-col" {...giveDrop}>
        {room ? (
          <ChatRoomSharedGroup
            worktreeId={worktreeId}
            chat={chat}
            chatTabId={chatTabId}
            rows={entry.shared}
            onSelect={show}
          />
        ) : null}
        {entry.parts.map((part, index) => (
          <div
            key={part[0]?.tabId}
            data-chat-room-tree-pane={index}
            className={cn('flex flex-col', index > 0 && 'mt-1')}
          >
            {/* A labeled break, so a part's rows still read as this chat's (FOR-464). */}
            {index > 0 ? <ChatRoomPartBreak part={index + 1} /> : null}
            {part.map((row) => {
              const tab = byId.get(row.tabId)
              return tab ? (
                <div
                  key={tab.id}
                  {...roomRowDragProps({ worktreeId, tabId: tab.id, shared: false })}
                  // ⌥-click: "Show too" (its own part) for the room on screen, else "Beside".
                  onClickCapture={(event) =>
                    roomRowAltClick(event, worktreeId, chatTabId, tab.id, room ? chat : null)
                  }
                >
                  <ChatRoomTreeRow
                    tab={tab}
                    title={aiTitles[tab.id] ?? liveTabTitle(tab, pages)}
                    fullTitle={liveTabTitle(tab, pages)}
                    isNew={row.isNew}
                    selected={row.on}
                    room={room}
                    chatTabId={chatTabId}
                    onSelect={() => show(tab.id)}
                  />
                </div>
              ) : null
            })}
          </div>
        ))}
        {/* New tabs join the end, so the Start box's landing row sits last. */}
        {aimed ? <StartBoxLandingRow indent={ROOM_ROW_INDENT} newRoom={false} /> : null}
      </div>
    </div>
  )
}
