// Forca fork (fleet/plans/start-box-results.md, step 2): what Enter or a click in the Start box asks
// for. Pure, so the rule is tested without the stores.

export type StartBoxPick = {
  /** ⌥ or ⌘ held: the new view starts a room of its own. */
  newRoom: boolean
  /** ⇧ held: the new tab opens behind the view on screen, and the box stays open. */
  background?: boolean
}

type Modifiers = { altKey: boolean; metaKey: boolean; shiftKey: boolean }

/** ⇧ counts only on the search field or a result row. */
export function startBoxPickFor(modifiers: Modifiers, onSearchOrResult: boolean): StartBoxPick {
  return {
    newRoom: modifiers.altKey || modifiers.metaKey,
    background: modifiers.shiftKey && onSearchOrResult
  }
}
