// Forca fork: Focus turns Calm on per mood (fleet/plans/essential-sites.md, step 4). Each mood keeps
// its own list of calm sites. While a session runs, a site is calm when your own switch is on or the
// session's mood calms it; with no session only your own switches count. One rule for every reader.
import { CALM_SITE_IDS, isCalmSiteId, type CalmSiteId } from './calm-rules'
import { FOCUS_MOODS, isStoredRecord, type FocusMood } from './focus-session'

export type CalmSwitches = Record<CalmSiteId, boolean>

/** Per mood, the sites changed from the default list (site -> calm or not). */
export type MoodCalmChanges = Partial<Record<FocusMood, Partial<Record<CalmSiteId, boolean>>>>

const SOCIAL: readonly CalmSiteId[] = ['facebook', 'instagram', 'x']

export const DEFAULT_MOOD_CALM: Record<FocusMood, readonly CalmSiteId[]> = {
  deep: CALM_SITE_IDS,
  write: CALM_SITE_IDS,
  review: [...SOCIAL, 'reddit', 'linkedin'],
  learn: SOCIAL
}

export function parseMoodCalmChanges(value: unknown): MoodCalmChanges {
  const out: MoodCalmChanges = {}
  if (!isStoredRecord(value)) {
    return out
  }
  for (const mood of FOCUS_MOODS) {
    const raw = value[mood]
    if (!isStoredRecord(raw)) {
      continue
    }
    const sites: Partial<Record<CalmSiteId, boolean>> = {}
    for (const [id, on] of Object.entries(raw)) {
      if (isCalmSiteId(id) && typeof on === 'boolean') {
        sites[id] = on
      }
    }
    out[mood] = sites
  }
  return out
}

function switchesOf(on: (id: CalmSiteId) => boolean): CalmSwitches {
  return {
    youtube: on('youtube'),
    x: on('x'),
    reddit: on('reddit'),
    linkedin: on('linkedin'),
    facebook: on('facebook'),
    instagram: on('instagram')
  }
}

/** The sites a mood calms: its default list with your changes on top. */
export function moodCalmSwitches(mood: FocusMood, changes: MoodCalmChanges): CalmSwitches {
  return switchesOf((id) => changes[mood]?.[id] ?? DEFAULT_MOOD_CALM[mood].includes(id))
}

/** Which sites are calm now: your own switches, plus the running session's mood list. */
export function calmSitesNow(
  own: CalmSwitches,
  session: { mood: FocusMood } | null,
  changes: MoodCalmChanges
): CalmSwitches {
  if (!session) {
    return own
  }
  const mood = moodCalmSwitches(session.mood, changes)
  return switchesOf((id) => own[id] || mood[id])
}
