/** What a tab's right-click menu offers for sharing. Null: the tab is not in a room's right pane. */
export type ShareMenuChoice = 'share' | 'give' | null

/**
 * Forca fork: a tab in the right pane of the room on screen can be shared with every room of the
 * workspace. A shared tab can be given back to the room on screen. Anywhere else, nothing.
 */
export function shareMenuChoice(args: {
  roomRight: string | null
  tabGroupId: string | undefined
  shared: boolean
}): ShareMenuChoice {
  if (!args.roomRight || args.tabGroupId !== args.roomRight) {
    return null
  }
  return args.shared ? 'give' : 'share'
}

/** The strip slot ids (visible ids) of the shared tabs among a strip's items, in strip order. */
export function sharedSlotIds(
  items: readonly { id: string; unifiedTabId: string }[],
  sharedIds: ReadonlySet<string>
): string[] {
  return items.filter((item) => sharedIds.has(item.unifiedTabId)).map((item) => item.id)
}

/** The tabs a room's strip draws: a folded shared section leaves its shared tabs out. */
export function stripTabIds(
  shown: readonly string[],
  shared: Readonly<Record<string, unknown>>,
  folded: boolean
): string[] {
  return folded ? shown.filter((id) => !Object.hasOwn(shared, id)) : [...shown]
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

/** Where a dragged tab lands in a room pane's strip: the section icon, or a tab (shared or not). */
export type ShareDropTarget = { kind: 'section' } | { kind: 'tab'; shared: boolean } | null

/**
 * What a drop in the room pane's strip does to the dragged tab. Onto the section icon or a shared
 * tab: it is shared. A shared tab dropped onto a room tab: it goes to the room on screen. Anything
 * else (a reorder inside one section, or a drop outside the strip) keeps it as it was.
 */
export function shareDropIntent(
  activeShared: boolean,
  target: ShareDropTarget
): 'share' | 'give' | null {
  if (!target) {
    return null
  }
  const intoSection = target.kind === 'section' || target.shared
  if (intoSection && !activeShared) {
    return 'share'
  }
  if (!intoSection && activeShared) {
    return 'give'
  }
  return null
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
