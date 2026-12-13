import { notShared } from '../../core'
import { isAgentRpcCaller } from '../../callers/rpc-caller-identity'
import { defineLayoutWriteMethod } from '../../layout-write-method'
import { selectsInList } from '../../../../bots/team-share/teammate-rules'
import { TabClose } from '../../../../../shared/rpc-contract/browser/browser-params'
import {
  BrowserOpenUrlParams,
  BrowserTabCreateParams
} from '../../../../../shared/rpc-contract/browser/browser-tab-create-params'
import { noteFleetTabOwner } from '../../../../fleet/chat-rooms/tab-owner-notify'

export const BROWSER_TAB_LIFECYCLE_METHODS = [
  defineLayoutWriteMethod({
    name: 'browser.tabCreate',
    ...notShared('workspace'),
    params: BrowserTabCreateParams,
    handler: async (params, { runtime, caller, pairedDeviceId, clientKind, signal, callerScope }) =>
      runtime
        .browserTabCreate(params, {
          ...(pairedDeviceId ? { pairedDeviceId } : {}),
          clientKind,
          ...(pairedDeviceId && isAgentRpcCaller(caller) ? { agent: true as const } : {}),
          signal,
          selectsHostList: selectsInList(callerScope, 'host')
        })
        // Forca fork: tell the window which chat asked for this tab.
        .then((created) => noteFleetTabOwner(params, created))
  }),
  defineLayoutWriteMethod({
    name: 'browser.openUrl',
    ...notShared('workspace'),
    params: BrowserOpenUrlParams,
    handler: async (params, { runtime, signal }) =>
      runtime.browserOpenUrlOnClient(params, { signal })
  }),
  defineLayoutWriteMethod({
    name: 'browser.tabClose',
    ...notShared('workspace'),
    params: TabClose,
    handler: async (params, { runtime }) => {
      const closed = await runtime.browserTabClose(params)
      // A served page's close is applied through a tracked write; the reply waits for it.

      await runtime.serveBrowserTabs.closesSettled()

      return closed
    }
  })
]
