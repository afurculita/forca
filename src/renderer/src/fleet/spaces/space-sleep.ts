import { useAppStore } from '@/store/index'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import type { AppState } from '@/store/types'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import {
  discardPersistentWebview,
  webviewRegistry
} from '@/components/browser-pane/host-guest/webview-registry'
import { browserGuestActivity } from '@/components/browser-pane/host-guest/browser-guest-activity'
import { browserPageVetoesGuestEviction } from '@/components/browser-pane/host-guest/retention/browser-guest-eviction-veto'
import { tabAgentState } from '../chat-rooms/chat-room-status'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { workspaceOwners, type ChatKey } from '../chat-rooms/tab-owner-model'
import { chatKeyForTab } from '../chat-rooms/tab-owner-resolve'
import { useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { findOwnTab } from '../chat-rooms/workspace-tabs'
import { pagesToSleep, sleepAfterMs, type SleepCandidate } from './spaces-model'
import { useSpaces } from './spaces-store'
import { shownSpace, spaceOfWorktree } from './space-data'

// How often spaces you left are checked; the shortest sleep time is 10 minutes.
const CHECK_EVERY_MS = 30_000

function roomIsBusy(state: AppState, chat: ChatKey): boolean {
  const chatTab = findOwnTab(state.unifiedTabsByWorktree, (tab) => chatKeyForTab(tab) === chat)
  const agent = chatTab ? tabAgentState(state.agentStatusByPaneKey, chatTab.tab) : null
  return agent === 'working' || agent === 'waiting' || agent === 'blocked'
}

/**
 * Every browser page that belongs to a room or is shared with all rooms, with what keeps it awake.
 */
function roomPages(state: AppState): SleepCandidate[] {
  const rooms = useChatRooms.getState().rooms
  const owners = useChatTabOwners.getState().byWorkspace
  const candidates: SleepCandidate[] = []
  for (const [worktreeId, tabs] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    const space = spaceOfWorktree(state, worktreeId)
    const { links, shared } = workspaceOwners(owners, worktreeId)
    for (const tab of space ? tabs : []) {
      const chat = links[tab.id]?.chat
      const inRoom = chat !== undefined && rooms[chat]?.on === true
      // A shared page sleeps with the space's rooms; no single chat keeps it awake.
      const isShared = Object.hasOwn(shared, tab.id)
      if (tab.contentType !== 'browser' || (!inRoom && !isShared) || !space) {
        continue
      }
      const browserTab = state.browserTabsByWorktree[worktreeId]?.find(
        (entry) => entry.id === tab.entityId
      )
      const roomBusy = chat && inRoom ? roomIsBusy(state, chat) : false
      for (const page of state.browserPagesByWorkspace[tab.entityId] ?? []) {
        candidates.push({
          pageId: page.id,
          space,
          running: page.loading || browserTab?.loading === true,
          roomBusy
        })
      }
    }
  }
  return candidates
}

/** Drops a hidden page's webview the way upstream's Memory Saver does; it keeps URL and scroll. */
async function sleepPage(pageId: string): Promise<boolean> {
  const webview = webviewRegistry.get(pageId)
  if (
    !webview ||
    browserGuestActivity.get(pageId)?.visible === true ||
    browserPageVetoesGuestEviction(pageId)
  ) {
    return false
  }
  try {
    return await discardPersistentWebview(pageId, webview, webview.getWebContentsId())
  } catch {
    return false
  }
}

/** One pass: puts to sleep the room pages of spaces left longer ago than the setting. */
export async function sleepLeftSpaces(now = Date.now()): Promise<string[]> {
  const state = useAppStore.getState()
  const spaces = useSpaces.getState()
  if (!spaces.on) {
    return []
  }
  const due = pagesToSleep({
    candidates: roomPages(state),
    leftAt: spaces.leftAt,
    current: shownSpace(state, spaces.current),
    now,
    sleepMs: sleepAfterMs(spaces.sleepAfter)
  }).filter((pageId) => webviewRegistry.has(pageId))
  const slept: string[] = []
  for (const pageId of due) {
    if (await sleepPage(pageId)) {
      slept.push(pageId)
    }
  }
  useSpaces.getState().markAsleep(slept)
  return slept
}

/** Checks now and then while the window is shown; a page that has its webview again is awake. */
export function registerSpaceSleep(): () => void {
  return installWindowVisibilityInterval({
    run: () => {
      const asleep = [...useSpaces.getState().asleep]
      useSpaces.getState().markAwake(asleep.filter((pageId) => webviewRegistry.has(pageId)))
      void sleepLeftSpaces()
    },
    intervalMs: CHECK_EVERY_MS
  })
}
