// Forca fork: runtime method for quick answers in the floating tab chat. The model runs on the
// tab's host with the user's Claude sign-in.
import { defineMethod, notShared } from '../../core'
import { FleetTabChatAskParams } from '../../../../../shared/rpc-contract/fleet/fleet-tab-chat-params'
import { askTabChat } from '../../../../fleet/tab-chat/tab-chat-ask'

export const FLEET_TAB_CHAT_METHODS = [
  defineMethod({
    name: 'fleetTabChat.ask',
    ...notShared('workspace'),
    params: FleetTabChatAskParams,
    handler: async (request, context) =>
      askTabChat(
        {
          getSettings: () => context.runtime.requireStore().getSettings(),
          getAgentEnvironment: () => context.runtime.getCommitMessageAgentEnvironmentResolvers()
        },
        request,
        context.signal
      )
  })
]
