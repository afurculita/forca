// Forca fork: words on the video button in the URL field (fleet/plans/youtube.md, "Finding the
// panel"). On the first few videos it says "Summary" so people learn what it is; when a summary of
// this video is already kept it says "Summary ready". Neither makes a model call.
const KEY = 'forca.video.labelVideos'
/** How many different videos show the "Summary" word before the button is an icon only. */
const INTRO_VIDEOS = 5

function seenVideos(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** Whether this video still gets the "Summary" word: one of the first few videos seen. */
export function introLabelFor(videoId: string): boolean {
  const seen = seenVideos()
  if (seen.includes(videoId)) {
    return true
  }
  if (seen.length >= INTRO_VIDEOS) {
    return false
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...seen, videoId]))
  } catch {
    // Storage off: the word shows this time only.
  }
  return true
}
