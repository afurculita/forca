// Forca fork: runtime method for quick answers in the floating tab chat. The model runs on the
// tab's host with the user's Claude sign-in.
import { defineMethod, notShared } from '../../core'
import {
  FleetTabChatAskParams,
  FleetTabChatCommandParams,
  FleetTabChatGuardTerminalParams
} from '../../../../../shared/rpc-contract/fleet/fleet-tab-chat-params'
import { askEnglishLine, askTabChat } from '../../../../fleet/tab-chat/tab-chat-ask'
import { guardTerminalSends } from '../../../../fleet/tab-chat/terminal-send-gate'

export const FLEET_TAB_CHAT_METHODS = [
  defineMethod({
    name: 'fleetTabChat.ask',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTabChatAskParams,
    handler: async (request, context) =>
      askTabChat(
        {
          getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetTabChat.command',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTabChatCommandParams,
    handler: async (request, context) =>
      askEnglishLine(
        {
          getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetTabChat.guardTerminal',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTabChatGuardTerminalParams,
    handler: async ({ terminal, worktreeId, tabId }) => {
      guardTerminalSends(terminal, { worktreeId, tabId })
      return { guarded: true }
    }
  })
]
