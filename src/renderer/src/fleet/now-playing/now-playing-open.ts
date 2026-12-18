// Forca fork: "take me there" for what plays (fleet/plans/media-player.md, step 2). Opens the
// workspace (so its space comes on screen), selects the tab and page, then scrolls the player
// into view.
import { activateBrowserPagePaletteResult } from '@/lib/browser/palette/browser-page-palette-activation'
import type { NowPlayingEntry } from './now-playing-model'
import { controlNowPlaying } from './now-playing-watch'

/** Wait for the page to show before scrolling, so the scroll lands in a laid-out page. */
const REVEAL_DELAY_MS = 250

export function openNowPlaying(
  entry: Pick<NowPlayingEntry, 'pageId' | 'tabId' | 'worktreeId'>
): boolean {
  const result = activateBrowserPagePaletteResult({
    pageId: entry.pageId,
    workspaceId: entry.tabId,
    worktreeId: entry.worktreeId
  })
  if (result.status !== 'activated') {
    return false
  }
  setTimeout(() => {
    void controlNowPlaying(entry.pageId, { type: 'reveal' })
  }, REVEAL_DELAY_MS)
  return true
}
