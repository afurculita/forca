import type { SharedTab, TabOwnerLink } from './tab-owner-model'

export type RoomTabMove = { tabId: string; groupId: string }

/**
 * Forca fork (fleet/plans/shared-tabs.md, step 7): what moves when a room comes on screen. A shared
 * tab in a pane this room leaves out goes to its main right pane and remembers that pane as home; it
 * goes back home once home shows again. The room's own tabs never stay in a pane it leaves out.
 */
export function roomTabMoves(input: {
  tabs: readonly { id: string; groupId: string }[]
  shared: Readonly<Record<string, SharedTab>>
  links: Readonly<Record<string, TabOwnerLink>>
  chat: string
  mainRight: string
  rightPanes: readonly string[]
  hidden: ReadonlySet<string>
}): { moves: RoomTabMove[]; homes: Record<string, string | null> } {
  const { tabs, shared, links, chat, mainRight, rightPanes, hidden } = input
  const moves: RoomTabMove[] = []
  const homes: Record<string, string | null> = {}
  for (const tab of tabs) {
    const entry = shared[tab.id]
    if (entry) {
      if (hidden.has(tab.groupId)) {
        moves.push({ tabId: tab.id, groupId: mainRight })
        homes[tab.id] = tab.groupId
      } else if (entry.home && entry.home !== tab.groupId) {
        if (!rightPanes.includes(entry.home)) {
          homes[tab.id] = null
        } else if (!hidden.has(entry.home)) {
          moves.push({ tabId: tab.id, groupId: entry.home })
          homes[tab.id] = null
        }
      } else if (entry.home) {
        homes[tab.id] = null
      }
    } else if (links[tab.id]?.chat === chat && hidden.has(tab.groupId)) {
      moves.push({ tabId: tab.id, groupId: mainRight })
    }
  }
  return { moves, homes }
}
