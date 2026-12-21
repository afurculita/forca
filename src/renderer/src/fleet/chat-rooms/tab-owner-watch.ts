import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { e2eConfig } from '@/app-shell/startup/e2e-config'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { FleetTabOwnerEvent } from '../../../../shared/fleet/chat-rooms/tab-owner-ids'
import { chatHasTabs, chatOpenTabIds, workspaceOwners } from './tab-owner-model'
import {
  chatKeyForTab,
  chatKeyFromOwnerIds,
  closedTabSnapshot,
  diffWorkspaceTabs,
  findBrowserPageTab,
  findOpenedFileOrTerminalTab
} from './tab-owner-resolve'
import { getChatTabOwner, useChatTabOwners } from './tab-owner-store'
import {
  applyPlacement,
  hasDeclaredTab,
  noteClickForNewTab,
  noteComingAgentTab,
  placeLandedTab,
  placeState,
  registerAgentHomes
} from './room-placement'
import { ownerHasRoom, placeNewTab } from './room-placement-model'
import { registerFleetChatRooms } from './chat-room-watch'
import { registerFleetSharedTerminalGuard } from './shared-terminal-guard-sync'
import { useChatRooms } from './chat-room-store'
import { setChatRoomMode } from './chat-room-actions'
import { registerFleetSpaces } from '../spaces/register-spaces'
import { registerFleetAgentDrive } from '../agent-drive/register-agent-drive'
import { registerRoomHistory } from './room-key-actions'
import { workspaceLooseLinks } from './loose-tree-model'
import { useLooseTrees } from './loose-tree-store'
import { moveLooseTabsOutOfRoom } from './room-move'
import { bringAgentOpenedPageIntoRoom } from '../agent-drive/agent-drive-room-rule'
import { offerToCloseChatTabs } from '../browser/sidebar-tabs/chat-close-offer'
import { splitsE2eHook } from './outside-splits'

// main answers the CLI once the tab exists, but a page drawn later can still be on its way.
const PAGE_WAIT_MS = 10_000

function onPointerDown(event: Event): void {
  if (event.target instanceof Element) {
    noteClickForNewTab(event.target)
  }
}

function onKeyDown(event: KeyboardEvent): void {
  if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element) {
    noteClickForNewTab(event.target)
  }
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
      !hasDeclaredTab(worktreeId) &&
      !owners.byWorkspace[worktreeId] &&
      !useChatRooms.getState().panes[worktreeId] &&
      Object.keys(workspaceLooseLinks(useLooseTrees.getState().byWorkspace, worktreeId)).length ===
        0
    ) {
      continue
    }
    const { added, removed } = diffWorkspaceTabs(before, tabs)
    for (const tab of added) {
      // Where it goes: the intent its caller declared, else the room on screen if it landed there.
      placeLandedTab(state, worktreeId, tab)
    }
    for (const tab of removed) {
      owners.close(worktreeId, closedTabSnapshot(previous, tab, Date.now()))
      useLooseTrees.getState().drop(worktreeId, tab.id)
      useChatRooms.getState().dropTab(tab.id)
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

function agentTabKind(tab: Tab): 'browser' | 'terminal' | 'file' {
  return tab.contentType === 'browser' || tab.contentType === 'terminal' ? tab.contentType : 'file'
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
      const full = useAppStore.getState()
      const placement = placeNewTab(
        { from: 'agent', chat, kind: agentTabKind(found.tab) },
        placeState(full, found.worktreeId, { landed: { pane: found.tab.groupId, tab: found.tab } })
      )
      // Linked to its chat; one placed by focus in another chat's room moves out to the person's panes.
      applyPlacement(found.worktreeId, found.tab, placement)
      // A page an agent opens opens in a room with its chat. A plain terminal is no chat to sit by.
      const tabs = full.unifiedTabsByWorktree[found.worktreeId] ?? []
      const owner = placement.home
      if (
        event.browserPageId &&
        owner !== 'tabs' &&
        owner !== 'shared' &&
        (owner !== chat || ownerHasRoom(tabs, useChatRooms.getState(), chat))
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
