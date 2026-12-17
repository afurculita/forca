// Forca fork: Copy Link removes tracking parameters first, like Crest's Super Copy
// (fleet/plans/adblock.md, step 6). The ad blocker's lists decide what goes.

/** Copies the link without utm_source, fbclid and the like; the link as it is when that fails. */
export async function copyCleanLink(url: string): Promise<void> {
  let clean = url
  try {
    clean = (await window.api.fleet?.adblock.cleanLink(url)) || url
  } catch {
    // The blocker is not running; the link is copied as it is.
  }
  await window.api.ui.writeClipboardText(clean)
}
