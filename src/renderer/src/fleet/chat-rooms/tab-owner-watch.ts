import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { e2eConfig } from '@/app-shell/startup/e2e-config'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { FleetTabOwnerEvent } from '../../../../shared/fleet/chat-rooms/tab-owner-ids'
import { isChatRoomOn } from './chat-room-model'
import { chatHasTabs, chatOpenTabIds, workspaceOwners, type ChatKey } from './tab-owner-model'
import {
  canHaveChatOwner,
  chatKeyForTab,
  chatKeyFromOwnerIds,
  chatTabIdAtClick,
  closedTabSnapshot,
  diffWorkspaceTabs,
  findBrowserPageTab,
  findOpenedFileOrTerminalTab,
  isInPopup
} from './tab-owner-resolve'
import { getChatTabOwner, useChatTabOwners } from './tab-owner-store'
import { bringChatOutOfRoomSide, moveViewOutOfOtherRoom } from './chat-out-of-room-side'
import {
  hasComingAgentTabs,
  noteComingAgentTab,
  registerAgentHomes,
  takeComingAgentTab
} from './agent-home'
import { agentOwnerOf, ownerHasRoom } from './agent-home-model'
import { chatRoomOwnerForNewTab, registerFleetChatRooms } from './chat-room-watch'
import { registerFleetSharedTerminalGuard } from './shared-terminal-guard-sync'
import { useChatRooms } from './chat-room-store'
import { setChatRoomMode } from './chat-room-actions'
import { registerFleetSpaces } from '../spaces/register-spaces'
import { registerFleetAgentDrive } from '../agent-drive/register-agent-drive'
import { registerRoomHistory } from './room-key-actions'
import {
  isFreeView,
  linkNewTabToView,
  mayOpenFromView,
  noteTerminalClick
} from './loose-tree-actions'
import { useLooseTrees } from './loose-tree-store'
import { moveLooseTabsOutOfRoom } from './room-move'
import { bringAgentOpenedPageIntoRoom } from '../agent-drive/agent-drive-room-rule'
import { placeDevPageUnderItsTerminal } from './dev-page-parent'
import { offerToCloseChatTabs } from '../browser/sidebar-tabs/chat-close-offer'
import { hasStartBoxPlacement, placeNewTabFromStartBox } from '../start-box/start-box-placement'
import { splitsE2eHook } from './outside-splits'

// A link's "Open in..." menu can take a few seconds to answer; later tabs are not the chat's.
const CLICK_CLAIM_MS = 15_000
// main answers the CLI once the tab exists, but a page drawn later can still be on its way.
const PAGE_WAIT_MS = 10_000

let lastChatClick: { tabId: string; at: number } | null = null

function onPointerDown(event: Event): void {
  if (!(event.target instanceof Element)) {
    return
  }
  const tabId = chatTabIdAtClick(event.target)
  if (tabId) {
    lastChatClick = { tabId, at: Date.now() }
  } else if (!isInPopup(event.target)) {
    lastChatClick = null
  }
  noteTerminalClick(event.target)
}

function onKeyDown(event: KeyboardEvent): void {
  if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element) {
    const tabId = chatTabIdAtClick(event.target)
    if (tabId) {
      lastChatClick = { tabId, at: Date.now() }
    }
  }
}

/** The chat the person just clicked a link or button in, if this new tab came from it. */
function claimChatClick(worktreeTabs: AppState['unifiedTabsByWorktree'][string]): ChatKey | null {
  const click = lastChatClick
  if (!click || Date.now() - click.at > CLICK_CLAIM_MS) {
    return null
  }
  const chatTab = worktreeTabs.find((tab) => tab.id === click.tabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (chat) {
    lastChatClick = null
  }
  return chat
}

// What onTabsChanged reads from the state before a change; it wakes only when one of these changes.
type TabsWatchState = Pick<
  AppState,
  | 'unifiedTabsByWorktree'
  | 'groupsByWorktree'
  | 'browserTabsByWorktree'
  | 'browserPagesByWorkspace'
  | 'openFiles'
>

const tabsWatchState = (state: AppState): TabsWatchState => ({
  unifiedTabsByWorktree: state.unifiedTabsByWorktree,
  groupsByWorktree: state.groupsByWorktree,
  browserTabsByWorktree: state.browserTabsByWorktree,
  browserPagesByWorkspace: state.browserPagesByWorkspace,
  openFiles: state.openFiles
})

function watchTabs(): () => void {
  let before = tabsWatchState(useAppStore.getState())
  return subscribeAppStoreKeys(
    [
      'unifiedTabsByWorktree',
      'groupsByWorktree',
      'browserTabsByWorktree',
      'browserPagesByWorkspace',
      'openFiles'
    ],
    () => {
      const state = useAppStore.getState()
      const previous = before
      before = tabsWatchState(state)
      onTabsChanged(state, previous)
    }
  )
}

function onTabsChanged(state: AppState, previous: TabsWatchState): void {
  if (state.unifiedTabsByWorktree === previous.unifiedTabsByWorktree) {
    return
  }
  const owners = useChatTabOwners.getState()
  for (const [worktreeId, tabs] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    const before = previous.unifiedTabsByWorktree[worktreeId]
    // A workspace seen for the first time is loading, not opening tabs.
    if (tabs === before || before === undefined) {
      continue
    }
    if (
      !lastChatClick &&
      !hasComingAgentTabs() &&
      !owners.byWorkspace[worktreeId] &&
      !useChatRooms.getState().panes[worktreeId] &&
      !mayOpenFromView(worktreeId) &&
      !hasStartBoxPlacement(worktreeId)
    ) {
      continue
    }
    const { added, removed } = diffWorkspaceTabs(before, tabs)
    for (const tab of added) {
      // An agent's tab, made in its chat's room: owned from the moment it lands (FOR-448).
      const agent = takeComingAgentTab(state, worktreeId, tab)
      if (agent) {
        owners.link(worktreeId, tab.id, agent.owner, 'agent', { from: agent.from })
        continue
      }
      // A new chat that landed on a room's right side (another chat's panes) moves to the chat pane.
      if (tab.contentType === 'agent-session') {
        queueMicrotask(() => bringChatOutOfRoomSide(worktreeId, tab.id))
      }
      // Started from the sidebar Start box: it lands where the box said (launcher-sidebar.md).
      if (placeNewTabFromStartBox(state, worktreeId, tab)) {
        continue
      }
      if (!canHaveChatOwner(tab)) {
        continue
      }
      // A click in a chat names the owner first, and the tab sits right under the chat. Else a
      // room on screen owns what lands on its right, under the view that was showing there.
      const clicked = claimChatClick(tabs)
      const from = clicked ? null : shownBefore(previous, worktreeId, tab)
      // Opened from a page no chat owns, it stays out of the room, under that page (step 6).
      const fromLoose = from !== null && isLooseOpener(before, worktreeId, from)
      const chat = clicked ?? (fromLoose ? null : chatRoomOwnerForNewTab(state, worktreeId, tab))
      if (chat && chatKeyForTab(tab) !== chat) {
        owners.link(worktreeId, tab.id, chat, 'user', { from })
      } else if (!chat) {
        // No chat took it: it may still sit under the view it was opened from (step 6).
        linkNewTabToView(state, worktreeId, tab)
      }
    }
    for (const tab of removed) {
      owners.close(worktreeId, closedTabSnapshot(previous, tab, Date.now()))
      useLooseTrees.getState().drop(worktreeId, tab.id)
      // A closed chat whose tabs are still open offers to close them too.
      const closedChat = chatKeyForTab(tab)
      if (closedChat) {
        // They leave its room's panes too (rooms-simplify.md step 3).
        queueMicrotask(() => moveLooseTabsOutOfRoom(worktreeId))
        const stillOpen = new Set(tabs.map((entry) => entry.id))
        offerToCloseChatTabs(
          worktreeId,
          tab,
          chatOpenTabIds(
            workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
            closedChat
          ).filter((id) => stillOpen.has(id))
        )
      }
      // A chat run in a terminal ends with its tab, so its links go too.
      const chat = tab.contentType === 'terminal' ? chatKeyForTab(tab) : null
      if (chat && chatHasTabs(useChatTabOwners.getState().byWorkspace, worktreeId, chat)) {
        owners.forgetChat(chat)
      }
      if (chat) {
        useChatRooms.getState().forget(chat)
      }
    }
  }
}

/** Whether the view a new tab was opened from is a page, file or terminal no chat owns. */
function isLooseOpener(before: readonly Tab[], worktreeId: string, tabId: string): boolean {
  const opener = before.find((tab) => tab.id === tabId)
  return !!opener && chatKeyForTab(opener) === null && isFreeView(worktreeId, tabId)
}

/** The tab that was on screen in the pane a new tab landed in, just before it came. */
function shownBefore(
  previous: Pick<AppState, 'groupsByWorktree'>,
  worktreeId: string,
  tab: Tab
): string | null {
  const group = previous.groupsByWorktree[worktreeId]?.find((entry) => entry.id === tab.groupId)
  const shown = group?.activeTabId
  return shown && shown !== tab.id ? shown : null
}

/** Records the owner of a tab an agent opened with `orca tab create`, `file open` or `terminal create`. */
function onTabOwner(event: FleetTabOwnerEvent): void {
  const chat = chatKeyFromOwnerIds(event)
  if (!chat) {
    return
  }
  // Sent before main makes the tab: it is linked as it lands (onTabsChanged).
  if (event.coming) {
    noteComingAgentTab(event)
    return
  }
  const tryLink = (
    state: Pick<
      AppState,
      'unifiedTabsByWorktree' | 'browserTabsByWorktree' | 'browserPagesByWorkspace'
    >
  ): boolean => {
    const found = event.browserPageId
      ? findBrowserPageTab(state, event.browserPageId)
      : findOpenedFileOrTerminalTab(state, event)
    if (found) {
      const tabs = state.unifiedTabsByWorktree[found.worktreeId] ?? []
      const rooms = useChatRooms.getState()
      const { owner, from } = agentOwnerOf(
        tabs,
        workspaceOwners(useChatTabOwners.getState().byWorkspace, found.worktreeId),
        rooms,
        chat
      )
      const terminal = tabs.find((tab) => chatKeyForTab(tab) === chat)
      const terminalIsChat = terminal?.viewMode === 'chat' || isChatRoomOn(rooms, chat)
      useChatTabOwners.getState().link(found.worktreeId, found.tab.id, owner, 'agent', { from })
      // An owner with a room had the tab made there (agent-home.ts). One without (a plain
      // terminal) had it placed by focus, maybe in a chat's room: it moves out to the person's panes.
      if (!ownerHasRoom(tabs, rooms, owner)) {
        moveViewOutOfOtherRoom(found.worktreeId, found.tab.id, owner)
      }
      // A local page from the chat itself goes under the room terminal serving it (LOCAL-316).
      if (event.browserPageId && from === null) {
        void placeDevPageUnderItsTerminal(
          found.worktreeId,
          found.tab.id,
          owner,
          event.browserPageId
        )
      }
      // A page an agent opens opens in a room with its chat. A plain terminal is no chat to sit by.
      if (
        event.browserPageId &&
        (terminalIsChat || owner !== chat || chat.startsWith('session:'))
      ) {
        bringAgentOpenedPageIntoRoom(found.worktreeId, found.tab.id, owner)
      }
    }
    return found !== null
  }
  if (tryLink(useAppStore.getState())) {
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = subscribeAppStoreKeys(
    ['unifiedTabsByWorktree', 'browserTabsByWorktree', 'browserPagesByWorkspace'],
    () => {
      if (tryLink(useAppStore.getState())) {
        stop()
        if (timer !== null) {
          clearTimeout(timer)
        }
      }
    }
  )
  timer = setTimeout(stop, PAGE_WAIT_MS)
}

/** Forca fork: starts tracking which chat owns which tab. Called once when the window starts. */
export function registerFleetChatRoomOwners(): () => void {
  const unsubs = [
    watchTabs(),
    registerFleetChatRooms(),
    registerFleetSpaces(),
    registerFleetAgentDrive(),
    registerFleetSharedTerminalGuard(),
    registerRoomHistory(),
    registerAgentHomes(),
    window.api.fleet?.chatRooms.onTabOwner(onTabOwner) ?? (() => {})
  ]
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('keydown', onKeyDown, true)
  if (import.meta.env.DEV || e2eConfig.exposeStore) {
    // E2E turns a chat with one tab into a room (its chip-row link shows from 2 tabs).
    // E2E also reads which chat owns a tab, and who opened it (FOR-448), and outside splits.
    Object.assign(window, {
      __forcaChatRooms: { setChatRoomMode, ownerOf: getChatTabOwner },
      __forcaSplits: splitsE2eHook
    })
  }
  return () => {
    unsubs.forEach((unsub) => unsub())
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('keydown', onKeyDown, true)
  }
}

/** Hook for upstream's chat delete: the chat's tabs stay open and lose their owner. */
export function forgetFleetChatRoomOwner(sessionId: string): void {
  useChatTabOwners.getState().forgetChat(`session:${sessionId}`)
  useChatRooms.getState().forget(`session:${sessionId}`)
}
