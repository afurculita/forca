// Forca fork: sends a question about a tab to `fleetTabChat.ask` (the picked agent and model) and
// keeps the thread.
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeRpcTargetForAuthorityKey } from '@/runtime/rpc/targets/runtime-client-target'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  TAB_CHAT_HISTORY_TURNS,
  TAB_CHAT_QUESTION_CHARS,
  TAB_CHAT_TURN_CHARS,
  capHead,
  type TabChatAnswer,
  type TabChatContext
} from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { nextAttachments } from './tab-chat-attachments'
import { getTabChatThread, useTabChat } from './tab-chat-store'
import type { TabChatChoice } from '../../../../shared/fleet/tab-chat/tab-chat-choice'
import { selectionLineCount } from './tab-context-build'
import { readTabChatContext } from './tab-context-read'

const ASK_TIMEOUT_MS = 120_000

/** Reads the tab again and keeps what it found, so the chips show what the next question sends. */
export async function refreshTabChatContext(tab: Tab): Promise<TabChatContext | null> {
  const context = await readTabChatContext(tab)
  useTabChat.getState().patchThread(tab.id, { context })
  return context
}

function contextToSend(
  context: TabChatContext | null,
  selectionOff: boolean
): TabChatContext | undefined {
  if (!context) {
    return undefined
  }
  if (!selectionOff || !context.selection) {
    return context
  }
  const { selection: _selection, ...rest } = context
  return rest
}

/** The part of the choice a quick answer uses: Fast and Ultracode only apply to agent starts. */
function tabChatAskChoice(choice: TabChatChoice): {
  agent: string
  model?: string
  effort?: string
} {
  return {
    agent: choice.agent,
    ...(choice.model ? { model: choice.model } : {}),
    ...(choice.effort ? { effort: choice.effort } : {})
  }
}

export async function askAboutTab(tab: Tab, rawQuestion: string): Promise<void> {
  const question = capHead(rawQuestion.trim(), TAB_CHAT_QUESTION_CHARS)
  const before = getTabChatThread(tab.id)
  if (!question || before.busy) {
    return
  }
  const history = before.turns
    .slice(-TAB_CHAT_HISTORY_TURNS)
    .map((turn) => ({ role: turn.role, text: capHead(turn.text, TAB_CHAT_TURN_CHARS) }))
  const { patchThread } = useTabChat.getState()
  patchThread(tab.id, {
    turns: [
      ...before.turns,
      {
        role: 'user',
        text: question,
        attached: nextAttachments(
          before,
          translate('fleet.tabChat.selection', 'Selection · {{count}} lines', {
            count: selectionLineCount(before.context?.selection ?? '')
          })
        )
      }
    ],
    busy: true,
    error: null
  })
  try {
    const context = before.contextOff ? null : await refreshTabChatContext(tab)
    const state = useAppStore.getState()
    const target = runtimeRpcTargetForAuthorityKey(
      getExecutionHostIdForWorktree(state, tab.worktreeId)
    ) ?? { kind: 'local' as const }
    const sent = contextToSend(context, getTabChatThread(tab.id).selectionOff)
    const answer = await callRuntimeRpc<TabChatAnswer>(
      target,
      'fleetTabChat.ask',
      {
        tabId: tab.id,
        question,
        history,
        ...tabChatAskChoice(useTabChat.getState().choice),
        ...(sent ? { context: sent } : {})
      },
      { timeoutMs: ASK_TIMEOUT_MS }
    )
    const now = getTabChatThread(tab.id)
    patchThread(tab.id, {
      turns: [...now.turns, { role: 'assistant', text: answer.text }],
      busy: false
    })
  } catch (error) {
    patchThread(tab.id, {
      busy: false,
      error: error instanceof Error ? error.message : String(error)
    })
  }
}
