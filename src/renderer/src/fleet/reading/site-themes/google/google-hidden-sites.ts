// Forca fork: sites hidden from Google results (fleet/plans/essential-sites.md, step 3, LOCAL-397),
// like uBlacklist. Saved in localStorage, one entry per site, so windows hiding at once keep each
// other's sites.
import { create } from 'zustand'
import { createSharedLocalJson } from '../../../shared-local-json/shared-local-json'

export type GoogleHiddenSites = { sites: Record<string, number> }

const SITE = /^[a-z0-9.-]+\.[a-z]{2,}$/

export function parseGoogleHiddenSites(raw: unknown): GoogleHiddenSites {
  const sites: Record<string, number> = {}
  if (typeof raw === 'object' && raw !== null && 'sites' in raw) {
    const stored: unknown = raw.sites
    if (typeof stored === 'object' && stored !== null) {
      for (const [site, at] of Object.entries(stored)) {
        if (SITE.test(site) && typeof at === 'number') {
          sites[site] = at
        }
      }
    }
  }
  return { sites }
}

/** The hidden sites, oldest first, as the page script takes them. */
export function hiddenSiteList(sites: Record<string, number>): string[] {
  return Object.entries(sites)
    .sort((a, b) => a[1] - b[1])
    .map(([site]) => site)
}

type State = GoogleHiddenSites & {
  hide: (site: string) => void
  unhide: (site: string) => void
  clear: () => void
}

const shared = createSharedLocalJson({
  key: 'forca.google.hidden-sites.v1',
  parse: parseGoogleHiddenSites,
  delayMs: 300,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'sites')
})

export const useGoogleHiddenSites = create<State>((set, get) => ({
  ...shared.load(),
  hide: (site) => {
    if (SITE.test(site) && get().sites[site] === undefined) {
      set({ sites: { ...get().sites, [site]: Date.now() } })
      shared.save()
    }
  },
  unhide: (site) => {
    if (get().sites[site] !== undefined) {
      const next = { ...get().sites }
      delete next[site]
      set({ sites: next })
      shared.save()
    }
  },
  clear: () => {
    set({ sites: {} })
    shared.save()
  }
}))

shared.connect(
  () => ({ sites: useGoogleHiddenSites.getState().sites }),
  (value) => useGoogleHiddenSites.setState(value)
)
