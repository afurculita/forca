// Forca fork: which sites are calm (fleet/plans/focus-tools.md, step 3), shared by every window.
// YouTube has no switch of its own here: its calm switch is Settings › Video › Focus, which already
// hides Shorts, the home feed and suggestions there. "Show feed once" is per page and not saved.
import { create } from 'zustand'
import {
  isCalmSiteId,
  type CalmSite,
  type CalmSiteId
} from '../../../../shared/fleet/focus/calm-rules'
import { isStoredRecord } from '../../../../shared/fleet/focus/focus-session'
import { useVideoSettings } from '../video/video-settings'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.calm.v1'

type Saved = { sites: Partial<Record<CalmSiteId, boolean>> }

function parseSaved(value: unknown): Saved {
  const raw = isStoredRecord(value) && isStoredRecord(value.sites) ? value.sites : {}
  const sites: Partial<Record<CalmSiteId, boolean>> = {}
  for (const [id, on] of Object.entries(raw)) {
    if (isCalmSiteId(id) && typeof on === 'boolean') {
      sites[id] = on
    }
  }
  return { sites }
}

type CalmState = Saved & {
  /** Page id -> the feed address shown anyway, until the page leaves it. */
  shownOnce: Record<string, string>
  setSite: (id: CalmSiteId, on: boolean) => void
  showFeedOnce: (pageId: string, url: string) => void
}

const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSaved,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'sites')
})

export const useCalm = create<CalmState>((set, get) => ({
  ...shared.load(),
  shownOnce: {},
  setSite: (id, on) => {
    set({ sites: { ...get().sites, [id]: on } })
    shared.save()
  },
  showFeedOnce: (pageId, url) => set({ shownOnce: { ...get().shownOnce, [pageId]: url } })
}))

shared.connect(
  () => ({ sites: useCalm.getState().sites }),
  (value) => useCalm.setState(value)
)

/** Turns calm on or off for a site; YouTube's is the video Focus switch. */
export function setCalmSite(id: CalmSiteId, on: boolean): void {
  if (id === 'youtube') {
    useVideoSettings.getState().set({ focus: on })
  } else {
    useCalm.getState().setSite(id, on)
  }
}

/** Calm is on for the site (null for none: false). */
export function useCalmOn(site: CalmSite | null): boolean {
  const youtube = useVideoSettings((state) => state.focus)
  const saved = useCalm((state) => (site ? state.sites[site.id] === true : false))
  return site?.id === 'youtube' ? youtube : saved
}

/** Every site's switch, for the list in the Focus popover. */
export function useCalmSwitches(): Record<CalmSiteId, boolean> {
  const youtube = useVideoSettings((state) => state.focus)
  const sites = useCalm((state) => state.sites)
  return {
    youtube,
    x: sites.x === true,
    reddit: sites.reddit === true,
    linkedin: sites.linkedin === true,
    facebook: sites.facebook === true,
    instagram: sites.instagram === true
  }
}
