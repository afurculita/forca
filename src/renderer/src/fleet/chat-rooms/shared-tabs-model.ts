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
