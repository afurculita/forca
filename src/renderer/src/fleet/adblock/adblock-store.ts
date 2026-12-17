// Forca fork: the ad blocker's settings and each page's blocked count, as main reports them
// (fleet/plans/adblock.md).
import { create } from 'zustand'
import {
  adblockHostOf,
  adblockOffSiteFor,
  type AdblockSettings,
  type AdblockState,
  type FleetAdblockApi
} from '../../../../shared/fleet/adblock/adblock-types'

type AdblockStore = {
  state: AdblockState | null
  /** Blocked count by guest webContents id. */
  counts: Record<number, number>
}

export const useAdblock = create<AdblockStore>(() => ({ state: null, counts: {} }))

function api(): FleetAdblockApi | undefined {
  return window.api.fleet?.adblock
}

let listening = false

/** Starts listening to main once; every user of the store calls it. */
export function listenToAdblock(): void {
  const adblock = api()
  if (listening || !adblock) {
    return
  }
  listening = true
  const refresh = (): void => {
    void adblock.state().then((state) => useAdblock.setState({ state }))
  }
  adblock.onChanged(refresh)
  adblock.onCount((counts) =>
    useAdblock.setState((store) => ({ counts: { ...store.counts, ...counts } }))
  )
  refresh()
}

export async function askAdblockCount(webContentsId: number): Promise<void> {
  const counts = await api()?.counts([webContentsId])
  if (counts) {
    useAdblock.setState((store) => ({ counts: { ...store.counts, ...counts } }))
  }
}

async function apply(change: Promise<AdblockState> | undefined): Promise<void> {
  const state = await change
  if (state) {
    useAdblock.setState({ state })
  }
}

export function updateAdblock(change: Partial<AdblockSettings>): Promise<void> {
  return apply(api()?.update(change))
}

export function setAdblockSite(pageUrl: string, on: boolean): Promise<void> {
  return apply(api()?.setSite(pageUrl, on))
}

export function updateAdblockListsNow(): Promise<void> {
  useAdblock.setState((store) =>
    store.state ? { state: { ...store.state, updating: true } } : store
  )
  return apply(api()?.updateLists())
}

/** The off-site entry that covers this page, or null. */
export function adblockOffSiteForPage(state: AdblockState | null, pageUrl: string): string | null {
  const host = adblockHostOf(pageUrl)
  return state && host ? adblockOffSiteFor(host, state.settings.offSites) : null
}
