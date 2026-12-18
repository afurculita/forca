// Forca fork: "✦ Ask about this video" in the video panel (fleet/plans/youtube.md, step 3). Opens
// the floating tab chat over the pane that shows this page, as ✦ Ask in the URL field does.
import { useAppStore } from '@/store/index'
import { readingPageInPane } from '../reading/reading-actions'
import { tabChatTabIn, toggleTabChatFor } from '../tab-chat/tab-chat-actions'
import { useTabChatSeed } from '../tab-chat/tab-chat-seed'
import { useTabChat } from '../tab-chat/tab-chat-store'

/** `text` goes into the chat's box (the transcript's "Ask" on selected words). */
export function askAboutVideo(pageId: string, text?: string): void {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return
  }
  const group = (state.groupsByWorktree[worktreeId] ?? []).find(
    (candidate) => readingPageInPane(state, worktreeId, candidate.id) === pageId
  )
  const pane = group ? { worktreeId, groupId: group.id } : null
  const tab = pane ? tabChatTabIn(state, pane) : null
  if (tab && text) {
    useTabChatSeed.getState().put(tab.id, text)
  }
  // Only opens: a second click must not close a chat the person is using.
  if (pane && tab && useTabChat.getState().open?.tabId !== tab.id) {
    toggleTabChatFor(pane)
  }
}
