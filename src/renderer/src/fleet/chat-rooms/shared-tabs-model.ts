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
