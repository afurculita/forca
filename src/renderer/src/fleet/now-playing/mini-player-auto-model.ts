// Forca fork: when the mini player opens and closes by itself (fleet/plans/media-player.md,
// decided 2026-12-19). Something that plays and was on screen opens it once it leaves the screen
// (another page, chat, workspace or app); coming back to it closes a mini player that opened
// by itself. Pure, so the rules are tested without a window.

export type MiniAutoInput = {
  /** Pages that play now, newest first. */
  playing: readonly string[]
  onScreen: (pageId: string) => boolean
  /** Playing pages seen on screen since they last opened the mini player. */
  seen: ReadonlySet<string>
  /** What the mini player shows; `auto` when it opened by itself. */
  target: { pageId: string; auto: boolean } | null
}

export type MiniAutoStep = {
  seen: Set<string>
  /** The page to open the mini player for, or null. */
  open: string | null
  /** Close the mini player: the page it opened for by itself is back on screen. */
  close: boolean
}

export function miniAutoStep(input: MiniAutoInput): MiniAutoStep {
  const seen = new Set<string>()
  for (const pageId of input.playing) {
    if (input.seen.has(pageId) || input.onScreen(pageId)) {
      seen.add(pageId)
    }
  }
  const close = input.target?.auto === true && input.onScreen(input.target.pageId)
  const open =
    input.target === null
      ? (input.playing.find((pageId) => seen.has(pageId) && !input.onScreen(pageId)) ?? null)
      : null
  return { seen, open, close }
}
