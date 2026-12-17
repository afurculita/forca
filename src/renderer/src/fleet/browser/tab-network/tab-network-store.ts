import { useEffect } from 'react'
import { create } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import {
  NO_TAB_NETWORK,
  type FleetTabNetwork,
  type FleetTabNetworkChange,
  type FleetTabNetworkResult
} from '../../../../../shared/fleet/tab-network'

// Forca fork (LOCAL-273): the renderer's copy of each tab's network settings. Main holds them;
// this mirrors main's answers and change events, so every window shows the same thing.

const useTabNetworkStore = create<{ byPage: Record<string, FleetTabNetwork> }>(() => ({
  byPage: {}
}))

function put(browserPageId: string, settings: FleetTabNetwork): void {
  useTabNetworkStore.setState((state) => ({
    byPage: { ...state.byPage, [browserPageId]: settings }
  }))
}

let listening = false

function listen(): void {
  const api = window.api.fleet?.devServer.tabNetwork
  if (listening || !api) {
    return
  }
  listening = true
  api.onChanged((event) => put(event.browserPageId, event.settings))
}

/** The tab's settings; reads them from main when the tab first shows. */
export function useTabNetwork(browserPageId: string): FleetTabNetwork {
  useEffect(() => {
    const api = window.api.fleet?.devServer.tabNetwork
    if (!api) {
      return
    }
    listen()
    let cancelled = false
    void api
      .read(browserPageId)
      .then((settings) => {
        if (!cancelled) {
          put(browserPageId, settings)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [browserPageId])
  return useTabNetworkStore((state) => state.byPage[browserPageId] ?? NO_TAB_NETWORK)
}

export async function setTabNetwork(
  browserPageId: string,
  change: FleetTabNetworkChange
): Promise<boolean> {
  const api = window.api.fleet?.devServer.tabNetwork
  if (!api) {
    return false
  }
  listen()
  const result = await api
    .set(browserPageId, change)
    .catch((): FleetTabNetworkResult => ({ ok: false, reason: 'failed' }))
  if (result.ok) {
    put(browserPageId, result.settings)
    return true
  }
  toast.error(
    result.reason === 'busy'
      ? translate(
          'fleet.tabNetwork.busy',
          'Could not change this tab’s network. Close its DevTools and try again.'
        )
      : result.reason === 'no-page'
        ? translate('fleet.tabNetwork.noPage', 'This tab’s page is not loaded.')
        : translate('fleet.tabNetwork.failed', 'Changing this tab’s network did not work.')
  )
  return false
}
