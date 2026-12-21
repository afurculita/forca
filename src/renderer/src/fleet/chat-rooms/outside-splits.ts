import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { arrangeChatRoom, currentChatRoomView, moveTabsToGroup } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import {
  besideResult,
  placeSplitParts,
  screenAfterUnsplit,
  splitRoom,
  type OutsideSplit,
  type ScreenEdge,
  type SplitBlock,
  type SplitPart
} from './outside-split-model'
import { isPaneOnScreen, ownPanes } from './screen-model'
import { screenOf, screenPanesOf, splitOnScreen } from './screen-state'
import { useScreens } from './screen-store'
import { findSplit, useSplits } from './split-store'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { findTab } from './workspace-tabs'
import { showTooOnAltClick } from './room-show-too'
import { roomAsk, type RoomAsk } from './chat-room-new-tab'
import { offerTabHere, showTab } from './room-show'

// Forca fork (fleet/plans/simple-screens.md, "Outside rooms: a split", build step 6): making,
// bringing back and undoing outside splits. Only the person does these, from the sidebar (a row's
// "Beside", ⌥-click, or a drop on an edge of the screen). Agents have no way to call them.

/** What a sidebar row adds to a split: its whole room for a chat or a room's row, else itself. */
export function rowPart(worktreeId: string, tabId: string): SplitPart | null {
  const tab = findTab(useAppStore.getState(), worktreeId, tabId)
  if (!tab) {
    return null
  }
  const rooms = useChatRooms.getState().rooms
  const own = chatKeyForTab(tab)
  // A native chat is a room once it is beside something; a terminal only when it is one already.
  if (own && (tab.contentType === 'agent-session' || rooms[own]?.on)) {
    return { kind: 'room', chat: own }
  }
  const owner = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId]
  return owner && rooms[owner.chat]?.on
    ? { kind: 'room', chat: owner.chat }
    : { kind: 'tab', tabId }
}

/** The one thing the screen shows when it is no split: the room, or the own tab in focus. */
function singleOnScreen(worktreeId: string): SplitPart | null {
  const state = useAppStore.getState()
  const panes = screenPanesOf(state, worktreeId)
  const screen = screenOf(state, worktreeId, panes)
  // The own panes on screen: one thing shown alone leaves the others out.
  const own = ownPanes(panes).filter((id) => isPaneOnScreen(screen, panes, id))
  if (panes.roomChat && (screen.kind === 'room' || own.length === 0)) {
    return { kind: 'room', chat: panes.roomChat }
  }
  const focused = state.activeGroupIdByWorktree[worktreeId]
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const pane = [...(focused && own.includes(focused) ? [focused] : []), ...own]
    .map((id) => groups.find((group) => group.id === id))
    .find((group) => group?.activeTabId)
  return pane?.activeTabId ? { kind: 'tab', tabId: pane.activeTabId } : null
}

function chatTabOf(worktreeId: string, chat: ChatKey): string | null {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  return tabs.find((tab) => chatKeyForTab(tab) === chat)?.id ?? null
}

/** A new empty pane outside every room for a tab that must leave `from`. Null when none fits. */
function newOwnPane(worktreeId: string, from: string, roomPanes: readonly string[]): string | null {
  const state = useAppStore.getState()
  const own = ownPanes(screenPanesOf(state, worktreeId))
  const source = roomPanes.includes(from) ? own[0] : from
  return source
    ? state.createEmptySplitGroup(worktreeId, source, 'right', { activate: false })
    : null
}

/**
 * Gives each own thing of the split a pane of its own, outside the room, one at a time through
 * main (as a drag does). A tab sharing its pane with a part before it, or sitting in a room pane,
 * moves to a new pane split off its own.
 */
function separateTabs(worktreeId: string, split: OutsideSplit, done: () => void): void {
  const state = useAppStore.getState()
  const panes = screenPanesOf(state, worktreeId)
  const used = new Set(panes.roomPanes)
  for (const part of split.parts) {
    if (part.kind !== 'tab') {
      continue
    }
    const groupId = findTab(state, worktreeId, part.tabId)?.groupId
    if (!groupId) {
      continue
    }
    if (!used.has(groupId)) {
      used.add(groupId)
      continue
    }
    const target = newOwnPane(worktreeId, groupId, panes.roomPanes)
    if (!target) {
      continue
    }
    moveTabsToGroup(worktreeId, [{ tabId: part.tabId, groupId: target }], () =>
      separateTabs(worktreeId, split, done)
    )
    return
  }
  done()
}

/**
 * Lays the split out on screen: its room comes into the room panes, each own thing gets its own
 * pane and is selected there, and `focus` (the part just added) gets the cursor.
 */
function layOutSplit(worktreeId: string, split: OutsideSplit, focus: SplitPart | null): void {
  const finish = (): void => {
    separateTabs(worktreeId, split, () => {
      const state = useAppStore.getState()
      const panes = screenPanesOf(state, worktreeId)
      const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
      const placed = placeSplitParts({
        split,
        roomChat: panes.roomChat,
        roomPanes: panes.roomPanes,
        groupOfTab: (tabId) => tabs.find((tab) => tab.id === tabId)?.groupId
      })
      for (const part of placed) {
        if (part.kind === 'tab') {
          // Selection only: no visit stamp, so the screen stays the split (screen-watch.ts).
          state.activateTab(part.tabId, { worktreeId, recordFocus: false })
        }
      }
      const target = focus
        ? focus.kind === 'tab'
          ? placed.find((part) => part.kind === 'tab' && part.tabId === focus.tabId)
          : placed.find((part) => part.kind === 'room')
        : null
      const groupId =
        target?.kind === 'tab' ? target.groupId : target ? panes.roomPanes[0] : undefined
      if (groupId) {
        useAppStore.getState().focusGroup(worktreeId, groupId)
      }
    })
  }
  const chat = splitRoom(split)
  const chatTabId = chat ? chatTabOf(worktreeId, chat) : null
  if (!chat || !chatTabId || currentChatRoomView(worktreeId)?.chat === chat) {
    finish()
    return
  }
  // The room part comes into the workspace's room panes; the split stays on screen meanwhile.
  useChatRooms.getState().setOn(chat, true)
  arrangeChatRoom(worktreeId, chatTabId, { done: finish })
}

function showSplitOnScreen(worktreeId: string, split: OutsideSplit, focus: SplitPart | null) {
  useChatRooms.getState().setAllTabsFor(null)
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  useScreens.getState().setScreen(worktreeId, { kind: 'split', id: split.id })
  layOutSplit(worktreeId, split, focus)
}

/** Shows a part alone, as a plain click on its row does. */
function showPart(worktreeId: string, part: SplitPart, tabId: string): void {
  const chatTabId = part.kind === 'room' ? chatTabOf(worktreeId, part.chat) : null
  if (part.kind === 'room' && chatTabId === tabId) {
    useChatRooms.getState().setOn(part.chat, true)
    arrangeChatRoom(worktreeId, chatTabId)
    return
  }
  showTab(worktreeId, tabId)
}

/**
 * Rule 7 (rooms-simplify.md): "Beside" on another room's tab, while a room is on screen. One room
 * shows at a time, so it is not refused silently: "This lives in …" offers "Move it here" and
 * "Share with all rooms". Null for a chat's own row, or with no room to move it to.
 */
function besideOfferHere(worktreeId: string, tabId: string): RoomAsk | null {
  const tab = findTab(useAppStore.getState(), worktreeId, tabId)
  const view = currentChatRoomView(worktreeId)
  return tab && view && !chatKeyForTab(tab) ? roomAsk(view) : null
}

export function splitBlockText(reason: SplitBlock): string {
  return reason === 'full' ? 'A split shows up to four parts' : 'A split shows one room at a time'
}

/**
 * "Beside": the row's thing (its whole room, for a chat or a room's row) goes beside what the
 * screen shows. The split on screen grows; else a new split is made of what is on screen and the
 * thing. `edge`: the edge of the screen it was dropped on (left and top put it first). Returns
 * why it could not, or null.
 */
export function putBeside(
  worktreeId: string,
  tabId: string,
  edge: ScreenEdge | null = null
): SplitBlock | null {
  const part = rowPart(worktreeId, tabId)
  if (!part) {
    return null
  }
  const result = besideResult(splitOnScreen(worktreeId) ?? singleOnScreen(worktreeId), part, edge)
  switch (result.kind) {
    case 'block': {
      const here = result.reason === 'room' ? besideOfferHere(worktreeId, tabId) : null
      if (here) {
        offerTabHere(here, tabId)
      } else {
        toast(splitBlockText(result.reason))
      }
      return result.reason
    }
    case 'show':
      showPart(worktreeId, part, tabId)
      return null
    case 'grow': {
      const split = findSplit(worktreeId, result.id)
      if (split) {
        const grown = { ...split, parts: result.parts }
        useSplits.getState().saveSplit(worktreeId, grown)
        showSplitOnScreen(worktreeId, grown, part)
      }
      return null
    }
    case 'new': {
      const split: OutsideSplit = {
        id: createNonSecureContextUuid(),
        direction: result.direction,
        parts: result.parts
      }
      useSplits.getState().saveSplit(worktreeId, split)
      showSplitOnScreen(worktreeId, split, part)
      return null
    }
  }
}

/**
 * Why "Beside" on this row cannot add it now, or null (shown on the menu item). Null too for
 * another room's tab, which offers "Move it here" instead.
 */
export function besideBlockFor(worktreeId: string, tabId: string): SplitBlock | null {
  const part = rowPart(worktreeId, tabId)
  const result = part
    ? besideResult(splitOnScreen(worktreeId) ?? singleOnScreen(worktreeId), part, null)
    : null
  if (result?.kind === 'block' && result.reason === 'room' && besideOfferHere(worktreeId, tabId)) {
    return null
  }
  return result?.kind === 'block' ? result.reason : null
}

/** Brings a saved split back on screen, as it was made. */
export function showSplit(worktreeId: string, id: string): void {
  const split = findSplit(worktreeId, id)
  if (split) {
    showSplitOnScreen(worktreeId, split, null)
  }
}

/**
 * "Unsplit": forgets the split. Nothing closes and no room changes. When it was on screen, the
 * room shows if the cursor is in it, else the person's own things.
 */
export function unsplit(worktreeId: string, id: string): void {
  const split = findSplit(worktreeId, id)
  if (!split) {
    return
  }
  if (splitOnScreen(worktreeId)?.id === id) {
    const state = useAppStore.getState()
    const focused = state.activeGroupIdByWorktree[worktreeId]
    const panes = screenPanesOf(state, worktreeId)
    const inRoom = !!focused && (panes.split?.roomPanes.includes(focused) ?? false)
    useScreens.getState().setScreen(worktreeId, screenAfterUnsplit(split, inRoom))
  }
  useSplits.getState().removeSplit(worktreeId, id)
}

/** Whether the row's room is the room on screen (alone or as a part of the split on screen). */
export function isRowInRoomOnScreen(worktreeId: string, chat: ChatKey): boolean {
  if (currentChatRoomView(worktreeId)?.chat !== chat) {
    return false
  }
  const state = useAppStore.getState()
  const panes = screenPanesOf(state, worktreeId)
  const screen = screenOf(state, worktreeId, panes)
  return (
    (screen.kind === 'room' && screen.chat === chat) ||
    (screen.kind === 'split' && (panes.split?.roomPanes.length ?? 0) > 0) ||
    (screen.kind === 'own' && ownPanes(panes).length === 0)
  )
}

/** ⌥-click on a sidebar row outside the room on screen: "Beside". Other clicks pass. */
export function besideOnAltClick(event: React.MouseEvent, worktreeId: string, tabId: string) {
  if (!event.altKey) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  putBeside(worktreeId, tabId)
}

/**
 * ⌥-click on a row under a chat: "Show too" when the row's room is the room on screen (the tab
 * gets its own part of the room), else "Beside" (its whole room goes beside what is on screen).
 */
export function roomRowAltClick(
  event: React.MouseEvent,
  worktreeId: string,
  chatTabId: string,
  tabId: string,
  room: ChatKey | null
): void {
  if (!event.altKey) {
    return
  }
  if (room && isRowInRoomOnScreen(worktreeId, room)) {
    showTooOnAltClick(event, worktreeId, chatTabId, tabId)
    return
  }
  besideOnAltClick(event, worktreeId, tabId)
}

/** For the "Side by side" shelf (step 7): the workspace's splits, and the one on screen. */
export function useWorkspaceSplits(worktreeId: string): {
  splits: readonly OutsideSplit[]
  onScreen: string | null
} {
  const splits = useSplits((s) => s.byWorktree[worktreeId]) ?? NO_SPLITS
  const onScreen = useScreens((s) => {
    const screen = s.screens[worktreeId]
    return screen?.kind === 'split' ? screen.id : null
  })
  return { splits, onScreen }
}

const NO_SPLITS: readonly OutsideSplit[] = []

/** What e2e reads and drives (window.__forcaSplits, in dev and e2e builds only). */
export const splitsE2eHook = {
  putBeside,
  unsplit,
  showSplit,
  splits: (worktreeId: string): readonly OutsideSplit[] =>
    useSplits.getState().byWorktree[worktreeId] ?? [],
  onScreen: (worktreeId: string): string | null => splitOnScreen(worktreeId)?.id ?? null
}
