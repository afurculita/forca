/** What a tab's menu offers for sharing. */
export type ShareMenuChoice = 'share' | 'give' | null

/**
 * Forca fork (rooms-simplify.md step 7): any tab can be shared with every room of the workspace,
 * a room's or one from Tabs, once the workspace has a room. Chats themselves are not tabs to share.
 * A shared tab can be given to the room on screen.
 */
export function shareMenuChoice(args: {
  shared: boolean
  /** The tab is a chat (or a terminal shown as one), not a thing a room shows. */
  isChat: boolean
  roomCount: number
  roomOnScreen: boolean
}): ShareMenuChoice {
  if (args.shared) {
    return args.roomOnScreen ? 'give' : null
  }
  return !args.isChat && args.roomCount > 0 ? 'share' : null
}

/**
 * The tab a terminal's own ⌘W should close through the room close path (room-tab-close.ts), so
 * that it asks first: a terminal with one pane (⌘W then ends the whole tab) that is shared or is a
 * room's parent. Null for any other terminal, which upstream closes its own way (one split pane,
 * or the tab with its running-process check).
 */
export function terminalCloseForRoom(args: {
  tabs: readonly { id: string; entityId: string; contentType: string }[]
  /** The terminal's own tab id (a tab's `entityId`). */
  terminalTabId: string
  paneCount: number
  /** Whether closing this tab asks first: it is shared, or a room's parent. */
  asks: (tabId: string) => boolean
}): string | null {
  if (args.paneCount > 1) {
    return null
  }
  const tab = args.tabs.find(
    (entry) =>
      entry.contentType === 'terminal' &&
      (entry.entityId === args.terminalTabId || entry.id === args.terminalTabId)
  )
  return tab && args.asks(tab.id) ? tab.id : null
}

/** Which closed shared tabs Undo can bring back: pages and files. A closed terminal's process is gone. */
export function canUndoSharedClose(kind: string): kind is 'browser' | 'editor' {
  return kind === 'browser' || kind === 'editor'
}

/**
 * Whether a room's sidebar "Shared with all rooms" group takes a dragged row: only one of this
 * room's own rows. A row from the Tabs list or another room passing over it on the way to a chat's
 * row must not share that tab with every room.
 */
export function sharedGroupTakesRow(
  drag: { worktreeId: string; tabId: string; shared: boolean },
  worktreeId: string,
  chat: string,
  links: Readonly<Record<string, { chat: string }>>
): boolean {
  return !drag.shared && drag.worktreeId === worktreeId && links[drag.tabId]?.chat === chat
}

/**
 * Each workspace's shared terminals that agents may only read, as PTY ids (sorted). A terminal the
 * person opened to agents ("Agents can type") is left out. Workspaces with none are left out too.
 */
export function readOnlySharedPtyIds(
  owners: Readonly<Record<string, { shared: Readonly<Record<string, { agentsCanType?: true }>> }>>,
  tabsByWorktree: Readonly<
    Record<string, readonly { id: string; entityId: string; contentType: string }[] | undefined>
  >,
  ptyIdsByTabId: Readonly<Record<string, readonly string[] | undefined>>
): Map<string, string[]> {
  const result = new Map<string, string[]>()
  for (const [worktreeId, workspace] of Object.entries(owners)) {
    const tabs = tabsByWorktree[worktreeId] ?? []
    const ptyIds = Object.entries(workspace.shared).flatMap(([tabId, entry]) => {
      const tab = tabs.find((item) => item.id === tabId)
      if (entry.agentsCanType || tab?.contentType !== 'terminal') {
        return []
      }
      return [...(ptyIdsByTabId[tab.entityId] ?? ptyIdsByTabId[tab.id] ?? [])]
    })
    if (ptyIds.length > 0) {
      result.set(worktreeId, [...new Set(ptyIds)].sort())
    }
  }
  return result
}
