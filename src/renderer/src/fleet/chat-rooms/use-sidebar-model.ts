import { useMemo, useSyncExternalStore } from 'react'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { openTabRowData } from '../browser/sidebar-tabs/open-tab-row-data'
import { useTabTidy } from '../browser/sidebar-tabs/tab-tidy-store'
import { chatLastActivityAt, listChats } from '../spaces/space-chat-list'
import { activeChatFilter } from '../spaces/space-chat-filter'
import { splitArchived } from '../spaces/chat-archive'
import { useChatArchive } from '../spaces/chat-archive-store'
import { spaceOfWorktree } from '../spaces/space-data'
import { useSpaces } from '../spaces/spaces-store'
import { savedTabAiTitles } from '../tab-titles/use-tab-ai-titles'
import { useTabTitles } from '../tab-titles/tab-titles-store'
import { useChatRooms } from './chat-room-store'
import { workspaceLooseLinks } from './loose-tree-model'
import { useLooseTrees } from './loose-tree-store'
import { roomRightPanes } from './room-right-panes'
import { useScreens } from './screen-store'
import { useSharedStripFold } from './shared-strip-fold-store'
import {
  roomTabOrder,
  sidebarModel,
  type SidebarChat,
  type SidebarChatInput,
  type SidebarModel,
  type SidebarModelInput
} from './sidebar-model'
import { useSplits } from './split-store'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { useOnScreenTabIds } from './use-on-screen-tabs'
import { isTasksTabEntry } from '../trackers/tasks-tab/tasks-tab-fixed'

// Forca fork (fleet/plans/rooms-simplify.md, step 8): sidebarModel's input, read from the stores,
// and one model per workspace shared by every sidebar row and by the keys.

const STORES = [
  useChatTabOwners,
  useChatRooms,
  useLooseTrees,
  useSplits,
  useScreens,
  useTabTidy,
  useTabTitles,
  useSharedStripFold,
  useSpaces,
  useChatArchive
]

let version = 0
const listeners = new Set<() => void>()
let stopAll: (() => void) | null = null

function bump(): void {
  version += 1
  listeners.forEach((listener) => listener())
}

function startListening(): () => void {
  // Nothing was heard while no row listened: what was kept is old.
  version += 1
  const stops = [
    subscribeAppStoreKeys(
      [
        'unifiedTabsByWorktree',
        'groupsByWorktree',
        'layoutByWorktree',
        'browserTabsByWorktree',
        'tabsByWorktree',
        'openFiles',
        'agentStatusByPaneKey'
      ],
      bump
    ),
    ...STORES.map((store) => store.subscribe(bump))
  ]
  // The chat rows change inside the status projection, which keeps its identity.
  let projection: AppState['agentStatusByPaneKey']['projection'] | null = null
  let stopProjection = (): void => {}
  const follow = (): void => {
    const next = useAppStore.getState().agentStatusByPaneKey.projection
    if (next !== projection) {
      stopProjection()
      projection = next
      const stop = next.subscribeChanges(bump)
      stopProjection = () => stop()
    }
  }
  follow()
  stops.push(subscribeAppStoreKeys(['agentStatusByPaneKey'], follow), () => stopProjection())
  return () => stops.forEach((stop) => stop())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  stopAll ??= startListening()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      stopAll?.()
      stopAll = null
    }
  }
}

/** The workspace's chat rows in the Chats list's order; the ones it leaves out come last. */
function chatRows(state: AppState, worktreeId: string): SidebarChatInput[] {
  const rows = state.agentStatusByPaneKey.projection
    .list(worktreeId)
    .filter((row) => row.rowSource !== 'subagent' && (row.lineage?.depth ?? 0) === 0)
  const marks = useChatArchive.getState().archived
  const { shown } = splitArchived(rows, (chat) => marks[chat.paneKey], chatLastActivityAt)
  const spaces = useSpaces.getState()
  const view = activeChatFilter(spaces.chatFilter, spaceOfWorktree(state, worktreeId)) ?? 'all'
  // Every row here is in the same workspace, so sorting by workspace name sorts by activity.
  const listed = listChats(shown, view, spaces.chatSort, {
    lastActivityAt: chatLastActivityAt,
    workspaceName: () => ''
  })
  const listedKeys = new Set(listed.map((row) => row.paneKey))
  return [...listed, ...rows.filter((row) => !listedKeys.has(row.paneKey))].map((row) => ({
    paneKey: row.paneKey,
    tabId: row.tab.id,
    listed: listedKeys.has(row.paneKey)
  }))
}

function modelInput(worktreeId: string, onScreen: ReadonlySet<string>): SidebarModelInput {
  const state = useAppStore.getState()
  const pages = state.browserTabsByWorktree[worktreeId]
  // The Tasks tab is the row pinned above Tabs (FOR-543), not one of the listed tabs.
  const tabs = (state.unifiedTabsByWorktree[worktreeId] ?? []).filter(
    (tab) => !isTasksTabEntry(pages, tab)
  )
  const rooms = useChatRooms.getState()
  const panes = rooms.panes[worktreeId]
  const screen = useScreens.getState().screens[worktreeId]
  const tidy = useTabTidy.getState()
  const rowData = new Map(
    tabs.map((tab) => [tab.id, openTabRowData(state, worktreeId, tab, false)])
  )
  // Tabs sorts by the names its rows show: the saved AI name, else the label.
  const aiTitles = tidy.sort === 'title' ? savedTabAiTitles(worktreeId, [...rowData.values()]) : {}
  return {
    tabs,
    panes: state.groupsByWorktree[worktreeId] ?? [],
    roomPanes: panes ? roomRightPanes(state.layoutByWorktree[worktreeId], panes) : [],
    owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    rooms: rooms.rooms,
    chats: chatRows(state, worktreeId),
    sharedFolded: useSharedStripFold.getState().folded[`sidebar:${worktreeId}`] === true,
    loose: workspaceLooseLinks(useLooseTrees.getState().byWorkspace, worktreeId),
    tidy: { sort: tidy.sort, group: tidy.group },
    sortData: (tabId) => {
      const row = rowData.get(tabId)
      return {
        title: aiTitles[tabId] ?? row?.label ?? '',
        url: row?.url ?? null,
        kind: row?.kind ?? '',
        openedAt: row?.openedAt ?? 0,
        lastSeen: row?.lastSeen ?? 0
      }
    },
    splits: useSplits.getState().byWorktree[worktreeId] ?? [],
    splitOnScreen: screen?.kind === 'split' ? screen.id : null,
    onScreen
  }
}

/** What the left sidebar lists for a workspace now, nothing lit. The keys read this. */
export function readSidebarModel(worktreeId: string): SidebarModel {
  return sidebarModel(modelInput(worktreeId, new Set()))
}

// One model per workspace for the rows, made again only when something it reads changes, and kept
// as the same object while it comes out the same, so rows redraw only when theirs changed.
const cache = new Map<string, { version: number; on: string; json: string; model: SidebarModel }>()

function cachedModel(worktreeId: string, onScreen: ReadonlySet<string>): SidebarModel {
  const on = [...onScreen].join('\n')
  const hit = cache.get(worktreeId)
  if (hit && hit.version === version && hit.on === on) {
    return hit.model
  }
  const model = sidebarModel(modelInput(worktreeId, onScreen))
  const json = JSON.stringify(model)
  const kept = hit && hit.json === json ? hit.model : model
  cache.set(worktreeId, { version, on, json, model: kept })
  return kept
}

/** The sidebar model of a workspace, with what is on screen lit. */
export function useSidebarModel(worktreeId: string): SidebarModel {
  const onScreen = useOnScreenTabIds(worktreeId)
  return useSyncExternalStore(subscribe, () => cachedModel(worktreeId, onScreen))
}

/** One chat's rows in the sidebar model; null while its tab is not open. */
export function useSidebarChat(worktreeId: string, paneKey: string): SidebarChat | null {
  const chat = useSidebarModel(worktreeId).chats.find((entry) => entry.paneKey === paneKey) ?? null
  // Compared by value, so a chat's rows redraw only when they change.
  const json = JSON.stringify(chat)
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the text is a SidebarChat (or null) made into JSON just above.
  return useMemo(() => JSON.parse(json) as SidebarChat | null, [json])
}

/** A room's tabs in sidebar order (its parent, Shared, its parts): its keys step through these. */
export function readRoomTabOrder(worktreeId: string, chat: ChatKey): string[] {
  const entry = readSidebarModel(worktreeId).chats.find((candidate) => candidate.chat === chat)
  return entry ? roomTabOrder(entry) : []
}
