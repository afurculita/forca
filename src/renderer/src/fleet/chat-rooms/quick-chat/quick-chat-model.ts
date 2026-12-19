/** What a key press in the quick prompt does. */
export type QuickChatKeyAction = 'open' | 'background' | null

/**
 * Enter opens the new chat, ⌥Enter starts it in the background, ⇧Enter is a new line. Keys while
 * an input method is composing text belong to it.
 */
export function quickChatKeyAction(event: {
  key: string
  altKey: boolean
  shiftKey: boolean
  metaKey: boolean
  ctrlKey: boolean
  isComposing: boolean
}): QuickChatKeyAction {
  if (event.key !== 'Enter' || event.isComposing || event.shiftKey) {
    return null
  }
  if (event.metaKey || event.ctrlKey) {
    return null
  }
  return event.altKey ? 'background' : 'open'
}

/** The chat or tab the person was looking at before a new room took the screen. */
export type QuickChatCameFrom = { worktreeId: string; tabId: string; title: string }

/** The place to go back to, when it is still open and is not the new chat itself. */
export function backTarget(
  cameFrom: QuickChatCameFrom | undefined,
  openTabIds: ReadonlySet<string>,
  newChatTabId: string
): QuickChatCameFrom | null {
  if (!cameFrom || cameFrom.tabId === newChatTabId || !openTabIds.has(cameFrom.tabId)) {
    return null
  }
  return cameFrom
}

/**
 * Whether a tab is in view: its workspace is on screen and it is the shown tab of a pane that is
 * drawn (`isHidden`: what the screen shows hides the other panes, screen-model.ts).
 */
export function isTabOnScreen(
  state: {
    activeWorktreeId: string | null
    groupsByWorktree: Record<
      string,
      readonly { id: string; activeTabId: string | null }[] | undefined
    >
  },
  target: Pick<QuickChatCameFrom, 'worktreeId' | 'tabId'>,
  isHidden: (groupId: string) => boolean = () => false
): boolean {
  return (
    state.activeWorktreeId === target.worktreeId &&
    (state.groupsByWorktree[target.worktreeId] ?? []).some(
      (group) => group.activeTabId === target.tabId && !isHidden(group.id)
    )
  )
}
