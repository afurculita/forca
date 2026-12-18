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
import {
  agentHomeGroup,
  agentOwnerOf,
  agentTerminalHomes,
  type AgentHomeInput,
  type AgentOwner
} from './agent-home-model'
import { useChatRooms } from './chat-room-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { workspaceOwners } from './tab-owner-model'
import { chatKeyFromOwnerIds, findBrowserPageTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'

// Forca fork (FOR-448): the glue for agent-home-model.ts. Main makes an agent's terminal where
// this window says its chat's room is; a page is placed here, where the window makes it. Either
// way the tab is linked to its chat the moment it lands, so it is never unowned.

// A tab announced but never made (a failed create) is forgotten after this long.
const COMING_MS = 30_000

type Coming = { worktreeId?: string; terminalTabId?: string; browserPageId?: string } & {
  owner: AgentOwner
  until: number
}

const coming: Coming[] = []

function homeInput(state: AppState, worktreeId: string): Omit<AgentHomeInput, 'takesKind'> {
  return {
    worktreeId,
    groups: state.groupsByWorktree[worktreeId] ?? [],
    tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
    layout: state.layoutByWorktree[worktreeId],
    rooms: useChatRooms.getState(),
    roomOwnPanes: useRoomOwnPanes.getState().byRoom
  }
}

function ownerOf(state: AppState, worktreeId: string, ids: FleetTabOwnerIds): AgentOwner | null {
  const chat = chatKeyFromOwnerIds(ids)
  if (!chat) {
    return null
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  return agentOwnerOf(
    state.unifiedTabsByWorktree[worktreeId] ?? [],
    owners,
    useChatRooms.getState(),
    chat
  )
}

/** Main's word, before it makes an agent's terminal, of which chat it belongs to. */
export function noteComingAgentTab(event: FleetTabOwnerEvent): void {
  const state = useAppStore.getState()
  const owner = event.worktreeId ? ownerOf(state, event.worktreeId, event) : null
  if (owner) {
    coming.push({
      worktreeId: event.worktreeId,
      terminalTabId: event.terminalTabId,
      owner,
      until: Date.now() + COMING_MS
    })
  }
}

/**
 * A page an agent asked for (`orca tab create`, its chat named by the CLI): the pane it is made in,
 * unselected, or null to place it as before. Notes the page so it is linked as it lands.
 */
export function agentPagePlacement(
  worktreeId: string,
  ids: FleetTabOwnerIds | undefined,
  browserPageId: string | undefined
): { targetGroupId: string } | null {
  const state = useAppStore.getState()
  const owner = ids && browserPageId ? ownerOf(state, worktreeId, ids) : null
  if (!owner) {
    return null
  }
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const groupId = agentHomeGroup(
    {
      ...homeInput(state, worktreeId),
      takesKind: (id) => paneTakesKind(groups, id, 'browser')
    },
    owner.owner
  )
  if (!groupId) {
    return null
  }
  coming.push({ worktreeId, browserPageId, owner, until: Date.now() + COMING_MS })
  return { targetGroupId: groupId }
}

/** Whether an agent's tab is on its way, so a workspace with no owners yet is still watched. */
export function hasComingAgentTabs(): boolean {
  return coming.length > 0
}

/** The owner of a new tab an agent asked for, taken off the list; null for any other tab. */
export function takeComingAgentTab(
  state: Pick<
    AppState,
    'unifiedTabsByWorktree' | 'browserTabsByWorktree' | 'browserPagesByWorkspace'
  >,
  worktreeId: string,
  tab: Tab
): AgentOwner | null {
  const now = Date.now()
  for (let index = coming.length - 1; index >= 0; index--) {
    const entry = coming[index]
    if (entry.until < now) {
      coming.splice(index, 1)
      continue
    }
    const matches = entry.terminalTabId
      ? entry.worktreeId === worktreeId &&
        tab.contentType === 'terminal' &&
        (tab.id === entry.terminalTabId || tab.entityId === entry.terminalTabId)
      : !!entry.browserPageId &&
        tab.contentType === 'browser' &&
        findBrowserPageTab(state, entry.browserPageId)?.tab.id === tab.id
    if (matches) {
      coming.splice(index, 1)
      return entry.owner
    }
  }
  return null
}

function homesNow(state: AppState): FleetAgentHomes {
  const owners = useChatTabOwners.getState().byWorkspace
  const homes: FleetAgentHomes = {}
  for (const [worktreeId] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    const groups = state.groupsByWorktree[worktreeId] ?? []
    const byChat = agentTerminalHomes({
      ...homeInput(state, worktreeId),
      owners: workspaceOwners(owners, worktreeId),
      takes: (id, kind) => paneTakesKind(groups, id, kind)
    })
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
    useRoomOwnPanes.subscribe(update),
    useChatTabOwners.subscribe(update)
  ]
  update()
  return () => unsubs.forEach((unsub) => unsub())
}
