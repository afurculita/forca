// Forca fork (fleet/plans/command-box.md, step 5): where the wide command box sits. Pure, so the
// rule is tested without a window.

/** A card's place: its top-left corner, its width, and how tall it may grow. */
export type Rect = { top: number; left: number; width: number; room: number }

/** The wide box's place: centred over the main pane, right of the sidebar, near its top. */
export function widePlace(
  frame: { top: number; right: number },
  view: { width: number; height: number }
): Rect {
  // A main pane too narrow for a wide box: centre it on the whole window instead.
  const fits = view.width - frame.right >= 480
  const left = fits ? frame.right : 0
  const span = fits ? view.width - frame.right : view.width
  const width = Math.min(760, span - 64)
  const top = frame.top + Math.round(Math.min(96, view.height * 0.12))
  return { top, left: left + Math.round((span - width) / 2), width, room: view.height - top - 48 }
}
