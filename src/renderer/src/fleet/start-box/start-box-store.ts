// Forca fork: the sidebar Start box asks one pane's tab bar to open its "+" menu under the box.
// The tab bar owns everything the menu needs, so the box only names the pane and where to anchor.
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { declareStartBoxTab, settleStartBoxAsk } from './start-box-ask'
import type { StartBoxPick } from './start-box-pick'
import { startBoxPane } from '../chat-rooms/room-aim-panes'
import { currentChatRoomView } from '../chat-rooms/chat-room-actions'
import { FORCA_START_BOX_IN_SIDEBAR } from './start-box-flag'
import { setStartBoxChildPlace, setStartBoxInChild, type ChildPlace } from './start-box-child'

type StartBoxState = {
  /** The box's element; the menu opens under it. */
  anchor: HTMLElement | null
  /** A pane's "+" that opened the box: the menu opens right under that button instead. */
  at: HTMLElement | null
  /** The pane whose "+" menu is open under the box, or null when it is closed. */
  groupId: string | null
  /** A view picked with a row's +: new views open under it instead of the view on screen. */
  target: string | null
  /** ⌥ is held: a new view starts a new room. */
  alt: boolean
  /** Opened from a view's or a room's "+": new views land there. The plain box always starts a new room. */
  aimed: boolean
  /**
   * Own results list (fleet/plans/start-box-results.md): type in the box, results in the sidebar.
   * On by default since step 6; '0' under OWN_LIST_KEY turns it off and brings the floating menu back.
   */
  ownList: boolean
  /** The layer over the sidebar where the pane's search field and results show (own list only). */
  listSlot: HTMLElement | null
  /** The text typed in the box's search field; kept so an open in the background keeps it. */
  query: string
  /** ⌘J popped the box out wide over the main pane (fleet/plans/command-box.md, step 5). */
  wide: boolean
}

const OWN_LIST_KEY = 'forca.startBox.ownList.v1'

function readOwnList(): boolean {
  try {
    return window.localStorage.getItem(OWN_LIST_KEY) !== '0'
  } catch {
    return true
  }
}

export const useStartBox = create<StartBoxState>(() => ({
  anchor: null,
  at: null,
  groupId: null,
  target: null,
  alt: false,
  aimed: false,
  ownList: readOwnList(),
  listSlot: null,
  query: '',
  wide: false
}))

/** Turns the own results list on or off; kept across restarts. Off by default until step 6. */
export function setStartBoxOwnList(on: boolean): void {
  try {
    window.localStorage.setItem(OWN_LIST_KEY, on ? '1' : '0')
  } catch {
    // Private storage can refuse; the switch still works until a restart.
  }
  closeStartBox()
  useStartBox.setState({ ownList: on })
}

// e2e tests that check the floating menu's own rows turn the list off, without a restart.
// Unit tests load this file without a window.
if (typeof window !== 'undefined') {
  Object.assign(window, { __forcaStartBox: { setOwnList: setStartBoxOwnList } })
}

export function setStartBoxListSlot(listSlot: HTMLElement | null): void {
  if (useStartBox.getState().listSlot !== listSlot) {
    useStartBox.setState({ listSlot })
  }
}

export function setStartBoxQuery(query: string): void {
  if (useStartBox.getState().query !== query) {
    useStartBox.setState({ query })
  }
}

/** Where the cursor was before the box opened; Esc on the empty box puts it back there. */
let focusBeforeOpen: HTMLElement | null = null

/** Gives the focus back to where it was before the box opened, when that is still on screen. */
export function restoreStartBoxFocus(): void {
  const element = focusBeforeOpen
  focusBeforeOpen = null
  if (element?.isConnected) {
    element.focus({ preventScroll: true })
  }
}

export function setStartBoxAnchor(anchor: HTMLElement | null): void {
  if (useStartBox.getState().anchor !== anchor) {
    useStartBox.setState({ anchor })
  }
}

/** The pane in focus: the active pane of the active workspace. */
export function focusedGroupId(): string | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  return (worktreeId ? state.activeGroupIdByWorktree[worktreeId] : null) ?? null
}

/** The pane whose "+" menu the box would open, or null when there is none or no box. */
function startBoxPaneFor(target: string | null, pane?: string): string | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  const targetGroup =
    pane ??
    (target && worktreeId
      ? (state.unifiedTabsByWorktree[worktreeId] ?? []).find((tab) => tab.id === target)?.groupId
      : undefined)
  const groupId = startBoxPane({
    focused: focusedGroupId(),
    targetGroup,
    room: worktreeId ? currentChatRoomView(worktreeId) : null
  })
  return groupId && useStartBox.getState().anchor ? groupId : null
}

/**
 * Opens the focused pane's "+" menu under the box. With `at`, a pane's own "+" button, the menu
 * opens right under that button instead. `pane`: a room's "+" names its part (rooms-simplify.md).
 * False when no pane is in focus.
 */
export function openStartBox(
  target: string | null = null,
  at: HTMLElement | null = null,
  pane?: string
): boolean {
  const groupId = startBoxPaneFor(target, pane)
  if (!groupId) {
    return false
  }
  if (useStartBox.getState().groupId === null) {
    const active = document.activeElement
    focusBeforeOpen = active instanceof HTMLElement && active !== document.body ? active : null
  }
  const aimed = target !== null || at !== null || pane !== undefined
  useStartBox.setState({ groupId, target, at, alt: false, aimed, query: '', wide: false })
  setStartBoxInChild(false)
  return true
}

/** Opens the box set to start a new chat in a child of the active workspace ("+" on Child
 *  workspaces): a new branch of it, or the place picked in the places menu. */
export function openStartBoxInChild(place?: ChildPlace): boolean {
  if (!openStartBox()) {
    return false
  }
  if (place) {
    setStartBoxChildPlace(place)
  } else {
    setStartBoxInChild(true)
  }
  return true
}

export function closeStartBox(): void {
  setStartBoxInChild(false)
  // A pick's ask must not outlive the box and claim a later new tab.
  settleStartBoxAsk()
  const { groupId, target, at, alt, aimed, query, wide } = useStartBox.getState()
  if (groupId !== null || target !== null || at !== null || alt || aimed || query !== '' || wide) {
    useStartBox.setState({
      groupId: null,
      target: null,
      at: null,
      alt: false,
      aimed: false,
      query: '',
      wide: false
    })
  }
}

/** The open box drawn wide over the main pane, or back in the sidebar. Same box, same text. */
export function setStartBoxWide(wide: boolean): void {
  if (useStartBox.getState().wide !== wide) {
    useStartBox.setState({ wide })
  }
}

let closedByEscape = false

/** Esc on the empty sidebar box: closes it, and the focus goes back to where it was. */
export function dismissStartBox(): void {
  closedByEscape = true
  closeStartBox()
}

/** Whether the last close was Esc; reading it clears it. */
export function takeStartBoxEscape(): boolean {
  const escaped = closedByEscape
  closedByEscape = false
  return escaped
}

/** Whether a new view from the open box starts a new room: ⌥ is held, or the box was not aimed. */
export function startBoxNewRoom(state: Pick<StartBoxState, 'alt' | 'aimed'>): boolean {
  return state.alt || !state.aimed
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

let backgroundPick = false

/** A pick in the open menu: notes where the tab it starts should land. */
export function noteStartBoxPick({ newRoom, background = false }: StartBoxPick): void {
  const box = useStartBox.getState()
  const { groupId, target } = box
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  backgroundPick = false
  if (!groupId || !worktreeId) {
    return
  }
  newRoom ||= !box.aimed
  const shownTabId =
    state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  const behind = background && shownTabId ? { groupId, tabId: shownTabId } : undefined
  backgroundPick = behind !== undefined
  if (newRoom) {
    declareStartBoxTab(worktreeId, { from: 'start-box', aim: 'new-room', background: behind })
    return
  }
  const parent = startBoxParentTab(state, groupId, target)
  if (parent) {
    declareStartBoxTab(worktreeId, {
      from: 'start-box',
      aim: 'under',
      parentTabId: parent.tab.id,
      background: behind
    })
  }
}

/** Whether the last pick was ⇧ (open in the background); reading it clears it. */
export function takeStartBoxBackgroundPick(): boolean {
  const picked = backgroundPick
  backgroundPick = false
  return picked
}

/** Read during the tab bar's render, which re-runs when the menu's open state changes. */
export function isStartBoxOpenFor(groupId: string | undefined): boolean {
  return groupId !== undefined && useStartBox.getState().groupId === groupId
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
  const { anchor, groupId } = useStartBox.getState()
  if (!FORCA_START_BOX_IN_SIDEBAR || !anchor) {
    return false
  }
  // ⌘T in the wide box puts it back in the sidebar, text and all.
  if (groupId !== null && useStartBox.getState().wide) {
    setStartBoxWide(false)
    return true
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
  if (useStartBox.getState().query.trim() !== '') {
    return true
  }
  noteStartBoxPick({ newRoom: startBoxNewRoom(useStartBox.getState()) })
  closeStartBox()
  return false
}
