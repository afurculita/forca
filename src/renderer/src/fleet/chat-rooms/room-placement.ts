import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type {
  FleetAgentHomes,
  FleetTabOwnerEvent,
  FleetTabOwnerIds
} from '../../../../shared/fleet/chat-rooms/tab-owner-ids'
import { paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import { keepStartBoxTabInBackground } from '../start-box/start-box-background'
import { moveTabsToGroup } from './chat-room-actions'
import { chatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useLooseTrees } from './loose-tree-store'
import { moveNewTabOutOfRoom } from './room-move'
import {
  agentTerminalHomes,
  placeNewTab,
  type PlaceIntent,
  type Placement,
  type PlaceState
} from './room-placement-model'
import { workspaceOwners } from './tab-owner-model'
import {
  canHaveChatOwner,
  chatKeyForTab,
  chatKeyFromOwnerIds,
  chatTabIdAtClick,
  findBrowserPageTab,
  isInPopup
} from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { findOwnTab, whenBrowserStripTab } from './workspace-tabs'

// Forca fork (fleet/plans/rooms-simplify.md step 5): the glue for room-placement-model.ts. A caller
// declares what it asks for before the tab is made; the owner watcher (tab-owner-watch.ts) places
// the tab by that intent as it lands. With none declared, one fallback: a tab that lands in a part
// of the room on screen is that room's.

/** An ask whose tab never came (a click that opened nothing, a failed create) is forgotten. */
const ASK_MS = 15_000

type Declared = {
  worktreeId: string
  intent: PlaceIntent
  /** Which new tab it is for. */
  fits: (tab: Tab, state: AppState) => boolean
  until: number
  /** A newer ask in the same slot replaces it (the last click, the last Start box pick). */
  slot?: 'pointer' | 'start-box'
}

const declared: Declared[] = []

export type DeclareOptions = Pick<Declared, 'slot'>

/** Declares where the next new tab that `fits` goes. Returns a call that drops the ask. */
export function declareNewTab(
  worktreeId: string,
  intent: PlaceIntent,
  fits: Declared['fits'],
  options: DeclareOptions = {}
): () => void {
  if (options.slot) {
    dropDeclared(options.slot)
  }
  const entry: Declared = { worktreeId, intent, fits, until: Date.now() + ASK_MS, ...options }
  declared.push(entry)
  return () => {
    const index = declared.indexOf(entry)
    if (index !== -1) {
      declared.splice(index, 1)
    }
  }
}

/** A new tab of one kind (a page, a terminal, an emulator). */
export const fitsKind =
  (kind: Tab['contentType']) =>
  (tab: Tab): boolean =>
    tab.contentType === kind

function dropDeclared(slot: NonNullable<Declared['slot']>): void {
  for (let index = declared.length - 1; index >= 0; index--) {
    if (declared[index].slot === slot) {
      declared.splice(index, 1)
    }
  }
}

/** Whether a new tab in this workspace may have been asked for, so the watcher looks. */
export function hasDeclaredTab(worktreeId: string): boolean {
  return declared.some((entry) => entry.worktreeId === worktreeId)
}

/**
 * The ask a new tab fits, taken off the list: an agent's own (named by its tab or page) first,
 * then the newest.
 */
function takeDeclared(state: AppState, worktreeId: string, tab: Tab): Declared | null {
  const now = Date.now()
  for (let index = declared.length - 1; index >= 0; index--) {
    if (declared[index].until < now) {
      declared.splice(index, 1)
    }
  }
  const fits = (entry: Declared): boolean =>
    entry.worktreeId === worktreeId && entry.fits(tab, state)
  const found =
    declared.findLast((entry) => entry.intent.from === 'agent' && fits(entry)) ??
    declared.findLast(fits)
  if (found) {
    declared.splice(declared.indexOf(found), 1)
  }
  return found ?? null
}

/** What the rule reads from the stores for one workspace. */
export function placeState(
  state: AppState,
  worktreeId: string,
  extra: Pick<PlaceState, 'landed'> & { emulator?: string | null } = {}
): PlaceState {
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const rooms = useChatRooms.getState()
  const side = chatSideView(state, rooms, worktreeId)
  return {
    worktreeId,
    groups,
    tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
    layout: state.layoutByWorktree[worktreeId],
    rooms,
    owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    side: side ? { chat: side.chat, left: side.left, right: side.right, room: side.room } : null,
    focused: state.activeGroupIdByWorktree[worktreeId] ?? null,
    takes: (groupId, kind) => paneTakesKind(groups, groupId, kind),
    emulator: extra.emulator ?? null,
    ...(extra.landed ? { landed: extra.landed } : {})
  }
}

/** Where a tab asked for now would go. */
export function placeNow(
  worktreeId: string,
  intent: PlaceIntent,
  emulator: string | null = null
): Placement {
  return placeNewTab(intent, placeState(useAppStore.getState(), worktreeId, { emulator }))
}

/** Gives a tab that just landed the home, and if needed the pane, its placement names. */
export function applyPlacement(worktreeId: string, tab: Tab, placement: Placement): void {
  const { home } = placement
  if (home !== 'tabs' && home !== 'shared') {
    if (canHaveChatOwner(tab) && chatKeyForTab(tab) !== home) {
      useChatTabOwners.getState().link(worktreeId, tab.id, home, placement.by)
    }
  } else if (home === 'tabs' && placement.under && placement.under !== tab.id) {
    // Opened from a view in Tabs: it sits under that view, even if the fallback gave it a room.
    useChatTabOwners.getState().release(worktreeId, tab.id)
    useLooseTrees.getState().add(worktreeId, tab.id, placement.under)
  }
  const target = placement.move
  if (target && target !== tab.groupId) {
    queueMicrotask(() =>
      moveTabsToGroup(worktreeId, [{ tabId: tab.id, groupId: target }], () => {
        if (placement.select) {
          useAppStore.getState().activateTab(tab.id, { worktreeId })
        }
      })
    )
  }
}

/** The owner watcher's seam: places a tab that just landed, by its declared intent or the fallback. */
export function placeLandedTab(state: AppState, worktreeId: string, tab: Tab): void {
  const ask = takeDeclared(state, worktreeId, tab)
  const intent = ask?.intent ?? { from: 'none' }
  const placement = placeNewTab(
    intent,
    placeState(state, worktreeId, { landed: { pane: tab.groupId, tab } })
  )
  applyPlacement(worktreeId, tab, placement)
  // The plain box opens in the focused pane, maybe the room's; a Tabs tab never stays there.
  if (intent.from === 'start-box' && placement.home === 'tabs' && canHaveChatOwner(tab)) {
    queueMicrotask(() => moveNewTabOutOfRoom(worktreeId, tab.id, placement.select))
  }
  if (intent.from === 'start-box' && intent.background) {
    keepStartBoxTabInBackground(worktreeId, intent.background, tab.id)
  }
}

/**
 * The watcher's pointer seam. A link or button clicked in a chat asks for its next tab; a click in
 * a terminal asks for the page a URL there opens. A click anywhere else (not in a menu, such as a
 * link's "Open in..." choices) drops the ask.
 */
export function noteClickForNewTab(target: Element): void {
  const tabs = useAppStore.getState().unifiedTabsByWorktree
  const chatTabId = chatTabIdAtClick(target)
  const chatTab = chatTabId ? findOwnTab(tabs, (tab) => tab.id === chatTabId) : null
  const chat = chatTab ? chatKeyForTab(chatTab.tab) : null
  if (chatTab && chat) {
    declareNewTab(chatTab.worktreeId, { from: 'chat-link', chat }, canHaveChatOwner, {
      slot: 'pointer'
    })
    return
  }
  const terminalId = target.closest('[data-terminal-tab-id]')?.getAttribute('data-terminal-tab-id')
  const terminal = terminalId ? findOwnTab(tabs, (tab) => tab.id === terminalId) : null
  if (terminal) {
    declareNewTab(
      terminal.worktreeId,
      { from: 'terminal-link', terminalTabId: terminal.tab.id },
      fitsKind('browser'),
      { slot: 'pointer' }
    )
    return
  }
  if (!isInPopup(target)) {
    dropDeclared('pointer')
  }
}

/** Shortens the wait of every ask in `slot` to `until` (a time), or ends them all with `drop`. */
export function settleDeclared(slot: NonNullable<Declared['slot']>, until: number | 'drop'): void {
  if (until === 'drop') {
    dropDeclared(slot)
    return
  }
  for (const entry of declared.filter((ask) => ask.slot === slot)) {
    entry.until = Math.min(entry.until, until)
  }
}

/** Places a tab that already opened, by the intent it was opened with, once its strip tab is there. */
export function placeOpenedPage(
  worktreeId: string,
  newBrowserTabId: string,
  intent: PlaceIntent
): void {
  whenBrowserStripTab(worktreeId, newBrowserTabId, (tabId) => {
    const state = useAppStore.getState()
    const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find((entry) => entry.id === tabId)
    if (tab) {
      const landed = { pane: tab.groupId, tab }
      applyPlacement(
        worktreeId,
        tab,
        placeNewTab(intent, placeState(state, worktreeId, { landed }))
      )
    }
  })
}

/**
 * Seam in upstream's "open beside this page" (a link with target=_blank, window.open, Open Link in
 * New Tab): the page goes where its opener lives. Its strip tab can come a moment after the page.
 */
export function placePageOpenedFromPage(
  worktreeId: string,
  openerTabId: string | null,
  newBrowserTabId: string
): void {
  if (openerTabId) {
    placeOpenedPage(worktreeId, newBrowserTabId, { from: 'page-link', openerTabId })
  }
}

/** The pane upstream's emulator button opens a new emulator in, inside the room on screen, or null. */
export function appButtonPane(worktreeId: string, from: string): string | null {
  return placeNow(worktreeId, { from: 'app-button', pane: from, kind: 'simulator' }).pane
}

/** Main's word, before it makes an agent's terminal, of which chat asked for it. */
export function noteComingAgentTab(event: FleetTabOwnerEvent): void {
  const chat = chatKeyFromOwnerIds(event)
  const terminalTabId = event.terminalTabId
  if (!event.worktreeId || !chat || !terminalTabId) {
    return
  }
  declareNewTab(
    event.worktreeId,
    { from: 'agent', chat, kind: 'terminal' },
    (tab) =>
      tab.contentType === 'terminal' && (tab.id === terminalTabId || tab.entityId === terminalTabId)
  )
}

/**
 * A page an agent asked for (`orca tab create`, its chat named by the CLI): the pane it is made in,
 * unselected, or null to place it as before. Declares the page so it is placed as it lands.
 */
export function agentPagePlacement(
  worktreeId: string,
  ids: FleetTabOwnerIds | undefined,
  browserPageId: string | undefined
): { targetGroupId: string } | null {
  const chat = ids ? chatKeyFromOwnerIds(ids) : null
  if (!chat || !browserPageId) {
    return null
  }
  const { pane } = placeNow(worktreeId, { from: 'agent', chat, kind: 'browser' })
  if (!pane) {
    return null
  }
  declareNewTab(
    worktreeId,
    { from: 'agent', chat, kind: 'browser' },
    (tab, state) =>
      tab.contentType === 'browser' && findBrowserPageTab(state, browserPageId)?.tab.id === tab.id
  )
  return { targetGroupId: pane }
}

function homesNow(state: AppState): FleetAgentHomes {
  const homes: FleetAgentHomes = {}
  for (const [worktreeId] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    const byChat = agentTerminalHomes(placeState(state, worktreeId))
    if (Object.keys(byChat).length > 0) {
      homes[worktreeId] = byChat
    }
  }
  return homes
}

/** Keeps main told where each chat's room is, for the agents' terminals. */
export function registerAgentHomes(): () => void {
  const send = window.api.fleet?.chatRooms.setAgentHomes
  if (!send) {
    return () => {}
  }
  let last = ''
  let queued = false
  const update = (): void => {
    if (queued) {
      return
    }
    queued = true
    queueMicrotask(() => {
      queued = false
      const homes = homesNow(useAppStore.getState())
      const text = JSON.stringify(homes)
      if (text !== last) {
        last = text
        send(homes)
      }
    })
  }
  const unsubs = [
    subscribeAppStoreKeys(
      ['groupsByWorktree', 'unifiedTabsByWorktree', 'layoutByWorktree'],
      update
    ),
    useChatRooms.subscribe(update),
    useChatTabOwners.subscribe(update)
  ]
  update()
  return () => unsubs.forEach((unsub) => unsub())
}
