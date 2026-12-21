import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { translate } from '@/i18n/i18n'
import { arrangeChatRoom, currentChatRoomView } from './chat-room-actions'
import type { ChatRoomView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { isRoomOnScreen } from './screen-state'
import { chatKeyForTab } from './tab-owner-resolve'
import { findTab } from './workspace-tabs'
import { declareNewTab, fitsKind, placeNow } from './room-placement'

/**
 * Where a room's "+" asks for a new tab (rooms-simplify.md rule 3; placed by room-placement-model): the room, by its chat's tab,
 * and the part, a pane of its right side. Every room "+" passes both; none selects a row to aim.
 */
export type RoomAsk = { worktreeId: string; chatTabId: string; pane: string }

/** The ask of a room's own buttons (its tab row or its header "+"), aimed at one of its parts. */
export function roomAsk(view: ChatRoomView, pane: string = view.right): RoomAsk {
  return { worktreeId: view.worktreeId, chatTabId: view.chatTabId, pane }
}

/**
 * The person asked to see something in the room of `chatTabId`: its hidden tabs come back (its own
 * saved entry).
 */
export function unhideRoomTabs(worktreeId: string, chatTabId: string): void {
  const rooms = useChatRooms.getState()
  const chatTab = findTab(useAppStore.getState(), worktreeId, chatTabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (chat) {
    rooms.setTabsHidden(chat, false)
  }
}

/**
 * Brings the asked room on screen with its tabs shown, then calls `open` with the asked part (the
 * room's main right pane once that part is gone). Nothing opens when the room's chat is gone.
 */
export function inAskedRoom(ask: RoomAsk, open: (pane: string, view: ChatRoomView) => void): void {
  const { worktreeId, chatTabId } = ask
  unhideRoomTabs(worktreeId, chatTabId)
  const go = (): void => {
    const view = currentChatRoomView(worktreeId)
    if (view?.chatTabId !== chatTabId) {
      return
    }
    const parts = roomRightPanes(useAppStore.getState().layoutByWorktree[worktreeId], view)
    open(parts.includes(ask.pane) ? ask.pane : view.right, view)
  }
  const onScreen =
    useAppStore.getState().activeWorktreeId === worktreeId &&
    currentChatRoomView(worktreeId)?.chatTabId === chatTabId &&
    isRoomOnScreen(worktreeId)
  if (onScreen) {
    go()
    return
  }
  // Another room (or none) is on screen: this one comes first, so the new tab lands in it.
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  arrangeChatRoom(worktreeId, chatTabId, { done: go })
}

/** "+" in a room: a new page or terminal in the asked room and part, shown, as the room's own. */
export function newChatRoomTab(ask: RoomAsk, kind: 'browser' | 'terminal'): void {
  inAskedRoom(ask, (asked, view) => {
    const { worktreeId } = ask
    const { pane, blocked } = placeNow(worktreeId, {
      from: 'room-plus',
      chat: view.chat,
      pane: asked,
      kind
    })
    if (blocked || !pane) {
      return
    }
    const release = declareNewTab(
      worktreeId,
      { from: 'room-plus', chat: view.chat, pane, kind },
      fitsKind(kind)
    )
    const made =
      kind === 'terminal'
        ? openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, pane)
        : useAppStore.getState().openNewBrowserTabInActiveWorkspace(pane)
    void made.catch((error: unknown) => {
      release()
      if (kind === 'terminal') {
        return
      }
      toast.error(
        error instanceof Error
          ? error.message
          : translate('fleet.chatRooms.newPageFailed', 'Could not open a new page')
      )
    })
  })
}
