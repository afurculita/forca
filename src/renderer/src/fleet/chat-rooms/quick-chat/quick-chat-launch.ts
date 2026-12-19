import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { translate } from '@/i18n/i18n'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { captureAgentTabLaunchContext } from '@/lib/agent-session/launch/pane/agent-tab-launch-context'
import { resolveTerminalAgentTabShortcut } from '@/components/terminal/keyboard-shortcuts/terminal-agent-tab-shortcut'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import type { AgentLaunchInputViews } from '../../../../../shared/agent-launch/choices/agent-launch-choices'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { liveTabTitle } from '../chat-chips-model'
import { setChatRoomMode } from '../chat-room-actions'
import { isPaneHiddenByScreen } from '../screen-state'
import type { ChatRunMode } from '../chat-room-start-model'
import { useChatRooms } from '../chat-room-store'
import type { ChatKey } from '../tab-owner-model'
import { chatKeyForTab } from '../tab-owner-resolve'
import { findTab } from '../workspace-tabs'
import { backTarget, isTabOnScreen, type QuickChatCameFrom } from './quick-chat-model'
import { useQuickChat } from './quick-chat-store'

/** ⌥⌘N, the sidebar's "+" and the space menu: the quick prompt, over the chat on screen. */
export function openQuickChat(worktreeId?: string | null): boolean {
  const target = worktreeId ?? useAppStore.getState().activeWorktreeId
  if (!target) {
    return false
  }
  useQuickChat.getState().open(target)
  return true
}

/** The tab in view in a workspace's focused pane, to come back to from the new chat. */
function tabInView(state: AppState, worktreeId: string): QuickChatCameFrom | null {
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  const group = state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === groupId)
  const tab = group?.activeTabId ? findTab(state, worktreeId, group.activeTabId) : undefined
  if (!tab) {
    return null
  }
  const title = liveTabTitle(tab, state.browserTabsByWorktree[worktreeId])
  return { worktreeId, tabId: tab.id, title }
}

/** Shows a tab again, in its own workspace. False when it has closed. */
function showTab(target: QuickChatCameFrom): boolean {
  const state = useAppStore.getState()
  if (!findTab(state, target.worktreeId, target.tabId)) {
    return false
  }
  if (state.activeWorktreeId !== target.worktreeId) {
    activateAndRevealWorkspace(target.worktreeId)
  }
  useAppStore.getState().activateTab(target.tabId, { worktreeId: target.worktreeId })
  return true
}

/** Where a new chat's Back button goes, or null when that place has closed. */
export function quickChatBackTarget(chat: ChatKey, chatTabId: string): QuickChatCameFrom | null {
  const from = useQuickChat.getState().cameFrom[chat]
  if (!from) {
    return null
  }
  const open = new Set(
    (useAppStore.getState().unifiedTabsByWorktree[from.worktreeId] ?? []).map((tab) => tab.id)
  )
  return backTarget(from, open, chatTabId)
}

/** The Back button and the toast's "Back": the chat or tab the person left. */
export function goBackFromQuickChat(chat: ChatKey, chatTabId: string): void {
  const target = quickChatBackTarget(chat, chatTabId)
  useQuickChat.getState().setCameFrom(chat, null)
  if (target) {
    showTab(target)
  }
}

// How long to wait for the new chat's tab and its session id; a host can take a few seconds.
const NEW_CHAT_WAIT_MS = 20_000

/** Chat tabs in a workspace now, so the new one can be told apart. */
function chatTabIds(state: AppState, worktreeId: string): Set<string> {
  return new Set(
    (state.unifiedTabsByWorktree[worktreeId] ?? [])
      .filter((tab) => chatKeyForTab(tab) !== null)
      .map((tab) => tab.id)
  )
}

/**
 * Calls `done` with the first chat tab that was not there before, once it has its key (a chat tab
 * gets its session id late). The launch's own answer may not name the tab, so this watches.
 */
function whenNewChat(
  worktreeId: string,
  before: ReadonlySet<string>,
  done: (chat: ChatKey, tabId: string) => void
): void {
  const find = (state: AppState): { chat: ChatKey; tabId: string } | null => {
    for (const tab of state.unifiedTabsByWorktree[worktreeId] ?? []) {
      const chat = before.has(tab.id) ? null : chatKeyForTab(tab)
      if (chat) {
        return { chat, tabId: tab.id }
      }
    }
    return null
  }
  const now = find(useAppStore.getState())
  if (now) {
    done(now.chat, now.tabId)
    return
  }
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    const found = find(useAppStore.getState())
    if (found) {
      finish()
      done(found.chat, found.tabId)
    }
  })
  const timer = setTimeout(() => finish(), NEW_CHAT_WAIT_MS)
  const finish = (): void => {
    stop()
    clearTimeout(timer)
  }
}

export type QuickChatStart = {
  worktreeId: string
  text: string
  mode: ChatRunMode
  background: boolean
  /** Called with the new chat once it has its key, before its room lays out. */
  onStarted?: (chat: ChatKey, chatTabId: string) => void
  /** This agent, not the default one: the tab chat's own pick. */
  agent?: TuiAgent
  /** Its model, effort and speed, as the chat page's picker hands them to a new chat. */
  launchInputs?: AgentLaunchInputViews
}

function afterStart(
  start: QuickChatStart,
  chat: ChatKey,
  tabId: string,
  from: QuickChatCameFrom | null
) {
  const room = start.mode === 'room'
  // Forca fork: "Let it act" in the floating tab chat hands its tab to the new chat first.
  start.onStarted?.(chat, tabId)
  if (start.background) {
    // The room lays itself out when the person opens it (chat-room-watch).
    useChatRooms.getState().setOn(chat, room)
    toast.message(
      translate('fleet.quickChat.startedInBackground', 'Started a new chat in the background'),
      {
        action: {
          label: translate('fleet.quickChat.open', 'Open'),
          onClick: () => showTab({ worktreeId: start.worktreeId, tabId, title: '' })
        }
      }
    )
    return
  }
  if (room) {
    setChatRoomMode(chat, true)
  } else {
    useChatRooms.getState().setOn(chat, false)
  }
  if (!from || from.tabId === tabId) {
    return
  }
  useQuickChat.getState().setCameFrom(chat, from)
  // After the room has laid itself out and come on screen: a chat still in view needs no "Back".
  setTimeout(() => {
    const state = useAppStore.getState()
    if (
      !isTabOnScreen(state, from, (groupId) =>
        isPaneHiddenByScreen(state, from.worktreeId, groupId)
      )
    ) {
      leftBehindToast(chat, tabId, from)
    }
  }, LAYOUT_SETTLE_MS)
}

// About how long a new room takes to move its tabs into place.
const LAYOUT_SETTLE_MS = 800

function leftBehindToast(chat: ChatKey, tabId: string, from: QuickChatCameFrom): void {
  toast.message(
    translate('fleet.quickChat.leftBehind', '"{{title}}" is still in the sidebar', {
      title: from.title
    }),
    {
      action: {
        label: translate('fleet.quickChat.back', 'Back'),
        onClick: () => goBackFromQuickChat(chat, tabId)
      }
    }
  )
}

function launch(start: QuickChatStart, agent: TuiAgent, from: QuickChatCameFrom | null): void {
  const context = captureAgentTabLaunchContext(start.worktreeId)
  const text = start.text.trim()
  whenNewChat(
    start.worktreeId,
    chatTabIds(useAppStore.getState(), start.worktreeId),
    (chat, tabId) => afterStart(start, chat, tabId, from)
  )
  launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    focusIntent: context.focusIntent,
    agent,
    worktreeId: start.worktreeId,
    groupId: context.groupId,
    launchSource: 'shortcut',
    ...start.launchInputs,
    // The same delivery the design view uses: the text is sent once the chat is ready.
    ...(text ? { prompt: text, promptDelivery: 'submit-after-ready' as const } : {}),
    ...(start.background ? { activate: false as const } : {})
  })
}

/**
 * Enter (or ⌥Enter) in the quick prompt: a new chat with the default agent, the text as its first
 * message, in the mode picked. With no text it opens an empty chat, as before.
 */
export function startQuickChat(start: QuickChatStart): void {
  const state = useAppStore.getState()
  const from = start.background ? null : tabInView(state, start.worktreeId)
  if (start.agent) {
    launch(start, start.agent, from)
    return
  }
  const resolved = resolveTerminalAgentTabShortcut({
    activeWorktreeId: start.worktreeId,
    keybindings: state.keybindings,
    matchShortcut: (actionId) => actionId === 'tab.newAgent'
  })
  if (resolved.agent) {
    launch(start, resolved.agent, from)
    return
  }
  void resolved.pendingAgent?.then((agent) => {
    if (agent) {
      launch(start, agent, from)
      return
    }
    toast.message(
      translate(
        'auto.components.Terminal.5b2c1a9e44',
        'No agent CLI detected — install one or pick a default agent in Settings.'
      )
    )
  })
}
