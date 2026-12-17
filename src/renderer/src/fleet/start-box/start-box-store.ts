// Forca fork: the sidebar Start box asks one pane's tab bar to open its "+" menu under the box.
// The tab bar owns everything the menu needs, so the box only names the pane and where to anchor.
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { noteStartBoxPlacement } from './start-box-placement'
import { startBoxPane } from './start-box-placement-model'
import { currentChatRoomView } from '../chat-rooms/chat-room-actions'
import { FORCA_START_BOX_IN_SIDEBAR } from './start-box-flag'

type StartBoxState = {
  /** The box's element; the menu opens under it. */
  anchor: HTMLElement | null
  /** The pane whose "+" menu is open under the box, or null when it is closed. */
  groupId: string | null
  /** A view picked with a row's +: new views open under it instead of the view on screen. */
  target: string | null
  /** ⌥ is held: a new view starts a new room. */
  alt: boolean
}

export const useStartBox = create<StartBoxState>(() => ({
  anchor: null,
  groupId: null,
  target: null,
  alt: false
}))

export function setStartBoxAnchor(anchor: HTMLElement | null): void {
  if (useStartBox.getState().anchor !== anchor) {
    useStartBox.setState({ anchor })
  }
  // The tab bars hide their own "+" while the box is on screen (a CSS rule on this flag).
  if (anchor && FORCA_START_BOX_IN_SIDEBAR) {
    document.documentElement.dataset.forcaStartBox = ''
  } else {
    delete document.documentElement.dataset.forcaStartBox
  }
}

/** The pane in focus: the active pane of the active workspace. */
export function focusedGroupId(): string | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  return (worktreeId ? state.activeGroupIdByWorktree[worktreeId] : null) ?? null
}

/** The pane whose "+" menu the box would open, or null when there is none or no box. */
function startBoxPaneFor(target: string | null): string | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  const targetGroup =
    target && worktreeId
      ? (state.unifiedTabsByWorktree[worktreeId] ?? []).find((tab) => tab.id === target)?.groupId
      : undefined
  const groupId = startBoxPane({
    focused: focusedGroupId(),
    targetGroup,
    room: worktreeId ? currentChatRoomView(worktreeId) : null
  })
  return groupId && useStartBox.getState().anchor ? groupId : null
}

/** Opens the focused pane's "+" menu under the box. False when no pane is in focus. */
export function openStartBox(target: string | null = null): boolean {
  const groupId = startBoxPaneFor(target)
  if (!groupId) {
    return false
  }
  useStartBox.setState({ groupId, target, alt: false })
  return true
}

export function closeStartBox(): void {
  const { groupId, target, alt } = useStartBox.getState()
  if (groupId !== null || target !== null || alt) {
    useStartBox.setState({ groupId: null, target: null, alt: false })
  }
}

export function setStartBoxAlt(alt: boolean): void {
  if (useStartBox.getState().alt !== alt) {
    useStartBox.setState({ alt })
  }
}

/** The view new things open under: the picked row, else the view on screen in the menu's pane. */
export function startBoxParentTab(
  state: Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree' | 'activeWorktreeId'>,
  groupId: string | null,
  target: string | null
): { worktreeId: string; tab: AppState['unifiedTabsByWorktree'][string][number] } | null {
  const worktreeId = state.activeWorktreeId
  if (!worktreeId || !groupId) {
    return null
  }
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const shown = state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)
  const id = target ?? shown?.activeTabId ?? null
  const tab = id ? tabs.find((entry) => entry.id === id) : undefined
  return tab ? { worktreeId, tab } : null
}

/** A pick in the open menu: notes where the tab it starts should land. */
export function noteStartBoxPick(alt: boolean): void {
  const { groupId, target } = useStartBox.getState()
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!groupId || !worktreeId) {
    return
  }
  if (alt) {
    noteStartBoxPlacement({ worktreeId, mode: 'new-room' })
    return
  }
  const parent = startBoxParentTab(state, groupId, target)
  if (parent) {
    noteStartBoxPlacement({ worktreeId, mode: 'under', parentTabId: parent.tab.id })
  }
}

/** Read during the tab bar's render, which re-runs when the menu's open state changes. */
export function isStartBoxOpenFor(groupId: string | undefined): boolean {
  return groupId !== undefined && useStartBox.getState().groupId === groupId
}

/** The text typed in the open menu's search field; empty when nothing is typed. */
function startBoxQuery(): string {
  const field = document.querySelector('[role="menu"] input')
  return field instanceof HTMLInputElement ? field.value : ''
}

/**
 * ⌘T while the box is on screen: the first press opens the box; a second press on the empty box
 * closes it, and the caller opens a terminal under the view the box was aimed at. True when the
 * box took the key, so the caller opens nothing.
 */
export function startBoxTakesNewTerminal(event: Event): boolean {
  // A focused terminal hands the same key event to the app twice; both get the first answer.
  const seen = newTerminalAnswers.get(event)
  if (seen !== undefined) {
    return seen
  }
  const taken = takeNewTerminal()
  newTerminalAnswers.set(event, taken)
  return taken
}

const newTerminalAnswers = new WeakMap<Event, boolean>()

function takeNewTerminal(): boolean {
  const { anchor, groupId, alt } = useStartBox.getState()
  if (!FORCA_START_BOX_IN_SIDEBAR || !anchor) {
    return false
  }
  if (groupId === null) {
    if (!startBoxPaneFor(null)) {
      return false
    }
    // Open once the key event is over: a focused terminal keeps the focus through its own key
    // handling, and a menu opened inside the same event loses the focus to it and closes.
    window.setTimeout(() => openStartBox(), 0)
    return true
  }
  if (startBoxQuery().trim() !== '') {
    return true
  }
  noteStartBoxPick(alt)
  closeStartBox()
  return false
}
