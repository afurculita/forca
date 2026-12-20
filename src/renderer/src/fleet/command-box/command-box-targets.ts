// Forca fork (fleet/plans/command-box.md, step 4): the stores behind the command box's send
// targets. The workspace's open chats (for `@` and "Send to"), the room on screen (for "Ask in this
// room"), the room's terminal (its last output goes with a message), and the sends themselves.
import { useMemo } from 'react'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { readTerminalContextText } from '@/lib/agent-session/context/terminal-context-text'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { currentChatRoomView, roomTabIds } from '../chat-rooms/chat-room-actions'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { chatKeyForTab } from '../chat-rooms/tab-owner-resolve'
import type { ChatKey } from '../chat-rooms/tab-owner-model'
import { chatTarget } from '../tab-chat/hand-to-agent'
import { startRoomAgentFor } from '../tab-chat/tab-chat-actions'
import { getTabChatTerminal } from '../tab-chat/tab-chat-terminal-registry'
import {
  lastLines,
  type CommandBoxChat,
  type CommandBoxRoomTarget,
  type CommandBoxTerminalContext
} from './command-box-target-model'

/** How much of a terminal's output a message carries. */
export const TERMINAL_CONTEXT_LINES = 60

const EMPTY_TABS: readonly Tab[] = []

/** The chat a tab shows: a native chat, or a terminal an agent was started in. */
function chatOfTab(state: AppState, tab: Tab): ChatKey | null {
  if (tab.contentType === 'agent-session') {
    return chatKeyForTab(tab)
  }
  if (tab.contentType !== 'terminal') {
    return null
  }
  const terminal = (state.tabsByWorktree[tab.worktreeId] ?? []).find(
    (entry) => entry.id === tab.entityId || entry.id === tab.id
  )
  return terminal?.launchAgent ? chatKeyForTab(tab) : null
}

export function workspaceChats(state: AppState, worktreeId: string): CommandBoxChat[] {
  return (state.unifiedTabsByWorktree[worktreeId] ?? EMPTY_TABS).flatMap((tab) => {
    const chat = chatOfTab(state, tab)
    return chat && tab.label.trim() ? [{ chat, tabId: tab.id, name: tab.label.trim() }] : []
  })
}

/** The open chats in the workspace, for `@` and "Send to". */
export function useWorkspaceChats(worktreeId: string | null): CommandBoxChat[] {
  const tabs = useAppStore((state) =>
    worktreeId ? state.unifiedTabsByWorktree[worktreeId] : undefined
  )
  const terminals = useAppStore((state) =>
    worktreeId ? state.tabsByWorktree[worktreeId] : undefined
  )
  return useMemo(
    () => (worktreeId && tabs ? workspaceChats(useAppStore.getState(), worktreeId) : []),
    // The store is read again when the workspace's tabs or terminals change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [worktreeId, tabs, terminals]
  )
}

function findTab(state: AppState, worktreeId: string, tabId: string): Tab | undefined {
  return (state.unifiedTabsByWorktree[worktreeId] ?? EMPTY_TABS).find((tab) => tab.id === tabId)
}

/** The view on screen: the focused pane's active tab. */
function viewOnScreen(state: AppState, worktreeId: string): Tab | undefined {
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  const group = state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === groupId)
  return group?.activeTabId ? findTab(state, worktreeId, group.activeTabId) : undefined
}

/** The room on screen and its chat, or the view on screen that a new chat would start from. */
export function roomTarget(state: AppState, worktreeId: string): CommandBoxRoomTarget | null {
  const room = currentChatRoomView(worktreeId)
  if (room) {
    const name = findTab(state, worktreeId, room.chatTabId)?.label ?? ''
    return { kind: 'chat', chat: room.chat, tabId: room.chatTabId, name }
  }
  const view = viewOnScreen(state, worktreeId)
  if (!view) {
    return null
  }
  const chat = chatOfTab(state, view)
  return chat
    ? { kind: 'chat', chat, tabId: view.id, name: view.label }
    : { kind: 'view', tabId: view.id, name: view.label }
}

/** Re-read when the view on screen or the rooms change. */
export function useRoomTarget(worktreeId: string | null): CommandBoxRoomTarget | null {
  const onScreen = useAppStore((state) => {
    if (!worktreeId) {
      return null
    }
    const groupId = state.activeGroupIdByWorktree[worktreeId]
    return state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === groupId)?.activeTabId
  })
  const rooms = useChatRooms((state) => state.rooms)
  return useMemo(
    () => (worktreeId ? roomTarget(useAppStore.getState(), worktreeId) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [worktreeId, onScreen, rooms]
  )
}

/** A terminal's text as the person sees it, when its pane is on screen. */
function terminalText(tab: Tab): string {
  const terminal = getTabChatTerminal(tab.entityId) ?? getTabChatTerminal(tab.id)
  return terminal ? readTerminalContextText(terminal).trim() : ''
}

/** More than a bare shell prompt: a single line says nothing the agent can use. */
function hasOutput(text: string): boolean {
  return text.split('\n').filter((line) => line.trim()).length >= 2
}

/**
 * The room's terminal whose output a message carries: a plain terminal (not an agent's) that shows
 * more than its prompt, the one in view first. Null when the room has none.
 */
export function roomTerminal(
  state: AppState,
  worktreeId: string
): CommandBoxTerminalContext | null {
  const room = currentChatRoomView(worktreeId)
  const view = viewOnScreen(state, worktreeId)
  const ids = room
    ? [
        ...(view ? [view.id] : []),
        useChatRooms.getState().rooms[room.chat]?.rootTabId ?? '',
        ...roomTabIds(worktreeId, room.chat, room.right)
      ]
    : view
      ? [view.id]
      : []
  for (const id of new Set(ids)) {
    const tab = id ? findTab(state, worktreeId, id) : undefined
    if (tab?.contentType === 'terminal' && !chatOfTab(state, tab) && hasOutput(terminalText(tab))) {
      return { tabId: tab.id, name: tab.label }
    }
  }
  return null
}

/** The last lines the terminal shows now, read when the message goes. */
export function readTerminalTail(worktreeId: string, tabId: string): string {
  const tab = findTab(useAppStore.getState(), worktreeId, tabId)
  return tab ? lastLines(terminalText(tab), TERMINAL_CONTEXT_LINES) : ''
}

/**
 * Sends the message into an open chat and brings that chat on screen. When the chat can't take it
 * (its agent is still starting, or has stopped), a notice says so and the text stays in the box.
 */
export async function sendToChat(
  worktreeId: string,
  chat: { chat: ChatKey; tabId: string; name: string },
  prompt: string
): Promise<boolean> {
  const target = chatTarget(chat.chat)
  const result = target ? await sendMessageToAgent({ worktreeId, target, prompt }) : null
  const sent = result?.status === 'sent' || result?.status === 'unconfirmed'
  if (sent) {
    useAppStore.getState().activateTab(chat.tabId, { worktreeId })
  } else {
    toast.error(
      translate('fleet.commandBox.sendRefused', '{{name}} can’t take a message right now', {
        name: chat.name
      }),
      {
        description: translate(
          'fleet.commandBox.sendRefusedDetail',
          'Your message is still in the box. Try again once its agent is running.'
        )
      }
    )
  }
  return sent
}

/**
 * "Ask in this room": a new chat that makes a room of the view on screen. It never sends into a
 * chat that already exists (that chat may be busy); only a picked "Send to ‹chat›" does that.
 */
export function askInRoom(
  worktreeId: string,
  target: CommandBoxRoomTarget,
  prompt: string
): boolean {
  if (target.kind === 'chat') {
    return false
  }
  const tab = findTab(useAppStore.getState(), worktreeId, target.tabId)
  if (!tab) {
    return false
  }
  startRoomAgentFor(tab, prompt)
  return true
}
