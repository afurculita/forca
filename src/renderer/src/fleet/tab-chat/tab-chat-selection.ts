// Forca fork: ✦ Ask on text selected in the reading view (fleet/plans/reading-mode.md, step 3).
// The chat over the page opens with the selection attached and the cursor in its box; the page
// text it sends is the reading view's clean article (tab-context-read.ts).
import { useAppStore } from '@/store/index'
import { refreshTabChatContext } from './tab-chat-ask-client'
import { floatingRoom, tabChatTabIn } from './tab-chat-actions'
import { useTabChat, type TabChatPane } from './tab-chat-store'

/** The chat box on screen. A window that just opened focuses its own box; this covers one that
 *  was open already. */
function focusChatInput(): void {
  requestAnimationFrame(() => {
    const inputs = document.querySelectorAll<HTMLTextAreaElement>('[data-tab-chat-input]')
    Array.from(inputs)
      .find((input) => input.offsetParent !== null)
      ?.focus()
  })
}

/** Opens the pane's floating chat on the selection. In a room whose chat floats over the tab,
 *  its window turns to the quick chat. False when the chat is off or the tab has no chat. */
export function askAboutSelection(pane: TabChatPane): boolean {
  const chat = useTabChat.getState()
  const tab = tabChatTabIn(useAppStore.getState(), pane)
  if (!chat.enabled || !tab) {
    return false
  }
  // Asking about a selection on purpose undoes an earlier × on the page or selection chip.
  chat.patchThread(tab.id, { contextOff: false, selectionOff: false })
  void refreshTabChatContext(tab)
  const room = floatingRoom(pane.worktreeId)
  if (room?.right === pane.groupId) {
    chat.setMode(pane.worktreeId, 'quick')
    chat.setCollapsed(pane.worktreeId, false)
  } else if (chat.open?.tabId !== tab.id) {
    chat.openFor({ ...pane, tabId: tab.id })
  }
  focusChatInput()
  return true
}
