// Forca fork: which sites are calm (fleet/plans/focus-tools.md, step 3), shared by every window.
// YouTube has no switch of its own here: its calm switch is Settings › Video › Focus, which already
// hides Shorts, the home feed and suggestions there. "Show feed once" is per page and not saved.
// Each Focus mood also keeps its own list (fleet/plans/essential-sites.md, step 4), YouTube included:
// a running session adds its mood's list to your own switches (`useCalmNow`, `calmSwitchesNow`).
import { create } from 'zustand'
import {
  isCalmSiteId,
  type CalmSite,
  type CalmSiteId
} from '../../../../shared/fleet/focus/calm-rules'
import {
  calmSitesNow,
  moodCalmSwitches,
  parseMoodCalmChanges,
  type CalmSwitches,
  type MoodCalmChanges
} from '../../../../shared/fleet/focus/calm-mood'
import { isStoredRecord, type FocusMood } from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { useVideoSettings } from '../video/video-settings'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.calm.v1'

type Saved = {
  sites: Partial<Record<CalmSiteId, boolean>>
  /** Each mood's changes from its default calm list. */
  moods: MoodCalmChanges
}

function parseSaved(value: unknown): Saved {
  const raw = isStoredRecord(value) && isStoredRecord(value.sites) ? value.sites : {}
  const sites: Partial<Record<CalmSiteId, boolean>> = {}
  for (const [id, on] of Object.entries(raw)) {
    if (isCalmSiteId(id) && typeof on === 'boolean') {
      sites[id] = on
    }
  }
  return { sites, moods: parseMoodCalmChanges(isStoredRecord(value) ? value.moods : undefined) }
}

type CalmState = Saved & {
  /** Page id -> the feed address shown anyway, until the page leaves it. */
  shownOnce: Record<string, string>
  setSite: (id: CalmSiteId, on: boolean) => void
  setMoodSite: (mood: FocusMood, id: CalmSiteId, on: boolean) => void
  showFeedOnce: (pageId: string, url: string) => void
}

const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSaved,
  split: (path) =>
    path.length === 0 ||
    (path.length === 1 && (path[0] === 'sites' || path[0] === 'moods')) ||
    (path.length === 2 && path[0] === 'moods')
})

export const useCalm = create<CalmState>((set, get) => ({
  ...shared.load(),
  shownOnce: {},
  setSite: (id, on) => {
    set({ sites: { ...get().sites, [id]: on } })
    shared.save()
  },
  setMoodSite: (mood, id, on) => {
    const { moods } = get()
    set({ moods: { ...moods, [mood]: { ...moods[mood], [id]: on } } })
    shared.save()
  },
  showFeedOnce: (pageId, url) => set({ shownOnce: { ...get().shownOnce, [pageId]: url } })
}))

shared.connect(
  () => ({ sites: useCalm.getState().sites, moods: useCalm.getState().moods }),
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

/** Your own calm switch is on for the site (null for none: false). Not the mood list. */
export function useCalmOn(site: CalmSite | null): boolean {
  const youtube = useVideoSettings((state) => state.focus)
  const saved = useCalm((state) => (site ? state.sites[site.id] === true : false))
  return site?.id === 'youtube' ? youtube : saved
}

function ownSwitches(sites: Saved['sites'], youtube: boolean): CalmSwitches {
  return {
    youtube,
    x: sites.x === true,
    reddit: sites.reddit === true,
    linkedin: sites.linkedin === true,
    facebook: sites.facebook === true,
    instagram: sites.instagram === true
  }
}

/** Your own switch for every site, for the list in the Focus popover. */
export function useCalmSwitches(): CalmSwitches {
  const youtube = useVideoSettings((state) => state.focus)
  const sites = useCalm((state) => state.sites)
  return ownSwitches(sites, youtube)
}

/** A mood's calm list, for the list on the Focus start card. */
export function useMoodCalmSwitches(mood: FocusMood): CalmSwitches {
  const moods = useCalm((state) => state.moods)
  return moodCalmSwitches(mood, moods)
}

/** Which sites are calm now (own switches plus the running session's mood). Every reader uses this. */
export function useCalmNow(): CalmSwitches {
  const own = useCalmSwitches()
  const mood = useFocus((state) => state.session?.mood ?? null)
  const moods = useCalm((state) => state.moods)
  return calmSitesNow(own, mood ? { mood } : null, moods)
}

/** `useCalmNow` outside React. */
export function calmSwitchesNow(): CalmSwitches {
  const { sites, moods } = useCalm.getState()
  const own = ownSwitches(sites, useVideoSettings.getState().focus)
  return calmSitesNow(own, useFocus.getState().session, moods)
}
