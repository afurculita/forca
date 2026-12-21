import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  groupTabRows,
  sortTabRows,
  type SortableRow,
  type TabGrouping,
  type TabSort
} from '../browser/sidebar-tabs/tab-tidy'
import { roomTabSection, type ChatRoomEntry } from './chat-room-model'
import { looseAncestors, type LooseLinks } from './loose-tree-model'
import type { OutsideSplit, SplitDirection, SplitPart } from './outside-split-model'
import { validRoomRoot } from './room-root-model'
import type { ChatKey, WorkspaceTabOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'

// Forca fork (fleet/plans/rooms-simplify.md, step 8): what the left sidebar lists for a workspace,
// worked out in one place. The sidebar draws it; the tab keys (⌘1-9, ⌃Tab), a room's keys and the
// "on screen" highlight read it. Pure, so every rule is tested alone (sidebar-model.test.ts).

export type SidebarTab = Pick<Tab, 'id' | 'entityId' | 'contentType' | 'lastFocusedAt'>

/** A pane and its tabs in tab row order, as the layout keeps them. */
export type PaneTabOrder = { id: string; tabOrder: readonly string[] }

/** A chat row of the workspace: `listed` is false when the Chats list leaves it out (a filter, archived). */
export type SidebarChatInput = { paneKey: string; tabId: string; listed: boolean }

export type SidebarModelInput = {
  tabs: readonly SidebarTab[]
  panes: readonly PaneTabOrder[]
  /** The rooms' right-side panes, first to last (one set per workspace). */
  roomPanes: readonly string[]
  owners: Pick<WorkspaceTabOwners, 'links' | 'shared'>
  rooms: Readonly<Partial<Record<ChatKey, Pick<ChatRoomEntry, 'on' | 'treeOpen' | 'rootTabId'>>>>
  /** The workspace's chat rows, in the Chats list's order. */
  chats: readonly SidebarChatInput[]
  /** The Shared group is folded (one fold per workspace). */
  sharedFolded: boolean
  loose: LooseLinks
  tidy: { sort: TabSort; group: TabGrouping }
  /** What Tabs sorts and groups its rows by. */
  sortData: (tabId: string) => SortableRow
  splits: readonly OutsideSplit[]
  splitOnScreen: string | null
  /** The tabs on screen now (screen-state.ts, onScreenTabIds): the one highlight. */
  onScreen: ReadonlySet<string>
}

export type SidebarRow = {
  tabId: string
  /** On screen now. */
  on: boolean
  /** An agent opened it and the person has not looked at it yet: the blue dot. */
  isNew: boolean
}

/** A Tabs row, with the views opened from it one level under it, oldest first. */
export type SidebarTabsRow = SidebarRow & { children: SidebarRow[] }

export type SidebarTabsGroup = { label: string | null; rows: SidebarTabsRow[] }

export type SidebarChat = {
  paneKey: string
  chat: ChatKey
  chatTabId: string
  /** The Chats list draws its row (not filtered out, not archived). */
  listed: boolean
  on: boolean
  room: boolean
  /** Its rows unfold under it (the room header folds them). */
  open: boolean
  /** A page room's parent: its row sits on top, above the chat's. */
  root: SidebarRow | null
  /** A room lists the tabs shared with all rooms first. Empty for a plain chat. */
  shared: SidebarRow[]
  /** Its own tabs, one list per part, each in its tab row's order. */
  parts: SidebarRow[][]
}

export type SidebarShelfRow = { split: OutsideSplit; on: boolean }

export type SidebarModel = {
  /** The "Side by side" shelf, above Tabs. */
  shelf: SidebarShelfRow[]
  tabs: SidebarTabsGroup[]
  chats: SidebarChat[]
  sharedFolded: boolean
}

/** The tab a chat row's pane key names: its agent session, else its terminal. */
export function chatTabForPane<T extends SidebarTab>(
  tabs: readonly T[],
  paneKey: string
): T | null {
  const tabId = paneKey.split(':')[0] ?? ''
  const sessionId = chatPaneKeySessionId(paneKey)
  return (
    tabs.find((tab) =>
      sessionId !== null
        ? tab.contentType === 'agent-session' && tab.entityId === sessionId
        : tab.id === tabId || (tab.contentType === 'terminal' && tab.entityId === tabId)
    ) ?? null
  )
}

/** An agent opened this tab and the person has not looked at it yet: it gets the blue dot. */
export function isNewAgentTab(
  owners: Pick<WorkspaceTabOwners, 'links'>,
  tab: Pick<Tab, 'id' | 'lastFocusedAt'>
): boolean {
  return owners.links[tab.id]?.by === 'agent' && tab.lastFocusedAt === undefined
}

/**
 * A room's tabs as its rows list them: one list per pane, each in its pane's tab order. The room's
 * right-side panes come first, in order; tabs in other panes follow; tabs in no pane come last.
 */
function partLists(
  tabIds: readonly string[],
  panes: readonly PaneTabOrder[],
  roomPanes: readonly string[]
): string[][] {
  const left = new Set(tabIds)
  const ordered = [
    ...roomPanes.flatMap((id) => panes.filter((pane) => pane.id === id)),
    ...panes.filter((pane) => !roomPanes.includes(pane.id))
  ]
  const lists: string[][] = []
  for (const pane of ordered) {
    const list = pane.tabOrder.filter((id) => left.delete(id))
    if (list.length > 0) {
      lists.push(list)
    }
  }
  const rest = tabIds.filter((id) => left.has(id))
  return rest.length > 0 ? [...lists, rest] : lists
}

/** The chats with a row: each listed row, then any room whose chat has none (keys still work). */
function chatEntries(input: SidebarModelInput): { input: SidebarChatInput; tab: SidebarTab }[] {
  const out: { input: SidebarChatInput; tab: SidebarTab }[] = []
  const seen = new Set<string>()
  for (const row of input.chats) {
    const tab = chatTabForPane(input.tabs, row.paneKey)
    if (tab && !seen.has(tab.id)) {
      seen.add(tab.id)
      out.push({ input: row, tab })
    }
  }
  for (const tab of input.tabs) {
    const chat = chatKeyForTab(tab)
    if (chat && input.rooms[chat]?.on === true && !seen.has(tab.id)) {
      seen.add(tab.id)
      out.push({ input: { paneKey: '', tabId: tab.id, listed: false }, tab })
    }
  }
  return out
}

/**
 * The Tabs list: the tabs no other list shows, sorted and grouped as Tabs is tidied. Left out:
 * chats, tabs an open chat owns (they sit under its row), and shared tabs while a room is open (its
 * Shared group lists them). A view opened from another sits one level under its top view.
 */
function tabsGroups(
  input: SidebarModelInput,
  openChats: ReadonlySet<ChatKey>,
  chatTabIds: ReadonlySet<string>,
  row: (tabId: string) => SidebarRow
): SidebarTabsGroup[] {
  const roomOpen = [...openChats].some((chat) => input.rooms[chat]?.on === true)
  const listed = input.tabs
    .filter((tab) => {
      if (chatTabIds.has(tab.id) || (roomOpen && Object.hasOwn(input.owners.shared, tab.id))) {
        return false
      }
      const owner = input.owners.links[tab.id]
      return !owner || !openChats.has(owner.chat)
    })
    .map((tab) => tab.id)
  const inList = new Set(listed)
  const children = new Map<string, string[]>()
  const top: string[] = []
  for (const id of listed) {
    const above = looseAncestors(input.loose, id).filter((step) => inList.has(step))
    const head = above.at(-1)
    if (head) {
      children.set(head, [...(children.get(head) ?? []), id])
    } else {
      top.push(id)
    }
  }
  const openedAt = (id: string): number => input.loose[id]?.at ?? 0
  const sorted = sortTabRows(
    top.map((id) => ({ ...input.sortData(id), id })),
    input.tidy.sort
  )
  return groupTabRows(sorted, input.tidy.group).map((group) => ({
    label: group.label,
    rows: group.rows.map((entry) => ({
      ...row(entry.id),
      children: [...(children.get(entry.id) ?? [])]
        .sort((a, b) => openedAt(a) - openedAt(b))
        .map(row)
    }))
  }))
}

/** What the left sidebar lists for a workspace. */
export function sidebarModel(input: SidebarModelInput): SidebarModel {
  const { owners, tabs } = input
  const byId = new Map(tabs.map((tab) => [tab.id, tab]))
  const row = (tabId: string): SidebarRow => {
    const tab = byId.get(tabId)
    return {
      tabId,
      on: input.onScreen.has(tabId),
      isNew: tab ? isNewAgentTab(owners, tab) : false
    }
  }
  const entries = chatEntries(input)
  // A terminal is a chat when a chat row names it, or when it is a room's chat.
  const chatTerminals = new Set(
    input.chats.flatMap((chat) => [chat.tabId, chat.paneKey.split(':')[0]])
  )
  const chatTabIds = new Set([
    ...entries.map((entry) => entry.tab.id),
    ...tabs
      .filter(
        (tab) =>
          tab.contentType === 'agent-session' ||
          (tab.contentType === 'terminal' &&
            (chatTerminals.has(tab.entityId) || chatTerminals.has(tab.id)))
      )
      .map((tab) => tab.id)
  ])
  const openChats = new Set(
    tabs.flatMap((tab) => {
      const chat = chatTabIds.has(tab.id) ? chatKeyForTab(tab) : null
      return chat ? [chat] : []
    })
  )
  const sharedIds = tabs.filter((tab) => Object.hasOwn(owners.shared, tab.id)).map((tab) => tab.id)
  const chats = entries.flatMap(({ input: chatRow, tab }): SidebarChat[] => {
    const chat = chatKeyForTab(tab)
    if (!chat) {
      return []
    }
    const entry = input.rooms[chat]
    const room = entry?.on === true
    const rootTabId = validRoomRoot({
      data: { rooms: input.rooms },
      chat,
      links: owners.links,
      tabs
    })
    const own = Object.entries(owners.links)
      .filter(([id, link]) => link.chat === chat && id !== rootTabId)
      .sort(([, a], [, b]) => a.at - b.at)
      .flatMap(([id]) => {
        const owned = byId.get(id)
        return owned && roomTabSection(owned.contentType) !== null ? [id] : []
      })
    return [
      {
        paneKey: chatRow.paneKey,
        chat,
        chatTabId: tab.id,
        listed: chatRow.listed,
        on: input.onScreen.has(tab.id),
        room,
        open: entry?.treeOpen !== false,
        root: rootTabId ? row(rootTabId) : null,
        shared: room ? sharedIds.map(row) : [],
        parts: partLists(own, input.panes, input.roomPanes).map((list) => list.map(row))
      }
    ]
  })
  return {
    shelf: input.splits.map((split) => ({ split, on: split.id === input.splitOnScreen })),
    tabs: tabsGroups(input, openChats, chatTabIds, row),
    chats,
    sharedFolded: input.sharedFolded
  }
}

/** A room's tabs in sidebar order: its parent, the Shared group, then its parts. */
export function roomTabOrder(chat: SidebarChat): string[] {
  return [
    ...(chat.root ? [chat.root.tabId] : []),
    ...chat.shared.map((entry) => entry.tabId),
    ...chat.parts.flat().map((entry) => entry.tabId)
  ]
}

/**
 * The workspace's tab ids in the order its sidebar rows show them, top to bottom: Tabs, then each
 * listed chat (its parent, its row, and its rows while they unfold). A folded Shared group draws
 * no rows, so its tabs are skipped. A tab shows once.
 */
export function sidebarTabOrder(model: SidebarModel): string[] {
  const order = [
    ...model.tabs.flatMap((group) =>
      group.rows.flatMap((entry) => [entry.tabId, ...entry.children.map((child) => child.tabId)])
    ),
    ...model.chats.flatMap((chat) =>
      chat.listed
        ? [
            ...(chat.root ? [chat.root.tabId] : []),
            chat.chatTabId,
            ...(chat.open
              ? [
                  ...(model.sharedFolded ? [] : chat.shared.map((entry) => entry.tabId)),
                  ...chat.parts.flat().map((entry) => entry.tabId)
                ]
              : [])
          ]
        : []
    )
  ]
  return [...new Set(order)]
}

/** "|" between parts side by side, "/" between parts one above the other. */
export function splitSeparator(direction: SplitDirection): string {
  return direction === 'column' ? '/' : '|'
}

/**
 * A shelf row's name: each part's name, joined by the split's separator. A part named by its own
 * sidebar row ("google.com", the chat's title); a part with no name yet is left out.
 */
export function splitRowName(
  split: Pick<OutsideSplit, 'direction' | 'parts'>,
  nameOf: (part: SplitPart) => string
): string {
  return split.parts
    .map((part) => nameOf(part).trim())
    .filter((name) => name.length > 0)
    .join(` ${splitSeparator(split.direction)} `)
}

/** The name of a tab part: its AI name when it has one, as its Tabs row shows, else its label. */
export function tabPartName(
  tabId: string,
  aiTitles: Readonly<Record<string, string>>,
  labels: ReadonlyMap<string, string>
): string {
  return aiTitles[tabId] ?? labels.get(tabId) ?? ''
}
