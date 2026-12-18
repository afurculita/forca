// Forca fork: "Hand to agent" for a terminal task (fleet/plans/tab-chat.md, step 5). The room's
// agent (a new one when the terminal has none) gets the task and the terminal's handle; main then
// holds each command it sends there until the person answers in the approval bar.
import { useAppStore } from '@/store/index'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeRpcTargetForAuthorityKey } from '@/runtime/rpc/targets/runtime-client-target'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import type { AgentMessageTarget } from '@/lib/agent-session/messaging/agent-message-target'
import { resolveTerminalHandleForPane } from '@/components/terminal-pane/clipboard/terminal-handle-copy'
import { handToAgentPrompt } from '../../../../shared/fleet/tab-chat/terminal-send-approval'
import { currentChatRoomView } from '../chat-rooms/chat-room-actions'
import type { ChatKey } from '../chat-rooms/tab-owner-model'
import { getChatTabOwner } from '../chat-rooms/tab-owner-store'
import { foldRoomChat, startRoomAgentFor } from './tab-chat-actions'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

export type TerminalTask = {
  worktreeId: string
  tabId: string
  leafId: string
  request: string
  cwd: string
  recent: string
}

/** Where a message for this chat goes: its native session, or its terminal's active pane. */
export function chatTarget(chat: ChatKey): AgentMessageTarget | null {
  if (chat.startsWith('session:')) {
    return { kind: 'structured-session', sessionId: chat.slice('session:'.length) }
  }
  const tabId = chat.slice('tab:'.length)
  const leafId = useAppStore.getState().terminalLayoutsByTabId[tabId]?.activeLeafId
  return leafId ? { kind: 'terminal', tabId, leafId } : null
}

/** Throws with a plain message when the hand-off cannot happen; nothing is sent then. */
export async function handTerminalTaskToAgent(task: TerminalTask): Promise<void> {
  const state = useAppStore.getState()
  const tab = (state.unifiedTabsByWorktree[task.worktreeId] ?? []).find((t) => t.id === task.tabId)
  if (!tab) {
    throw new Error('This terminal is gone.')
  }
  const handle = await resolveTerminalHandleForPane({
    tabId: task.tabId,
    leafId: task.leafId,
    ptyId: state.ptyIdsByTabId[task.tabId]?.[0] ?? null,
    callRuntime: window.api.runtime.call
  })
  const target = runtimeRpcTargetForAuthorityKey(
    getExecutionHostIdForWorktree(state, task.worktreeId)
  ) ?? { kind: 'local' as const }
  // The hold goes on before the agent hears of the terminal, so no command can slip through.
  await callRuntimeRpc(target, 'fleetTabChat.guardTerminal', {
    terminal: handle,
    worktreeId: task.worktreeId,
    tabId: task.tabId
  })
  await sendToTabRoomAgent(tab, handToAgentPrompt({ ...task, handle }))
}

/** Sends a task to the chat that owns this tab, or starts the room's agent with it. */
export async function sendToTabRoomAgent(tab: Tab, prompt: string): Promise<void> {
  const owner = getChatTabOwner(tab.worktreeId, tab.id)?.chat ?? null
  if (!owner) {
    startRoomAgentFor(tab, prompt)
    return
  }
  const agent = chatTarget(owner)
  if (!agent) {
    throw new Error('The chat that owns this terminal is not ready.')
  }
  const result = await sendMessageToAgent({ worktreeId: tab.worktreeId, target: agent, prompt })
  if (result.status !== 'sent' && result.status !== 'unconfirmed') {
    throw new Error('The chat that owns this terminal could not take the task.')
  }
  const room = currentChatRoomView(tab.worktreeId)
  if (room?.chat === owner) {
    foldRoomChat(room)
  }
}
