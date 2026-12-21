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

type EnterModifiers = Modifiers & { ctrlKey: boolean }

/**
 * The key that starts the typed task in a new child workspace (fleet/plans/child-workspaces.md):
 * ⌃Enter on a Mac. Elsewhere Ctrl is the command key (Ctrl+Enter sends), so it is Ctrl+⇧+Enter.
 */
export function isChildEnter(event: EnterModifiers & { key: string }, mac: boolean): boolean {
  if (event.key !== 'Enter' || event.altKey || !event.ctrlKey) {
    return false
  }
  return mac ? !event.metaKey && !event.shiftKey : event.shiftKey && !event.metaKey
}

/** How long a pick's ask still waits for its new tab once the box has closed. */
export const CLOSED_BOX_ASK_MS = 3_000

/**
 * Until when a pick's ask waits once the box closed at `now`: its tab is on its way or never
 * comes, so the ask must not claim a later new tab (a ⌘T or a "+").
 */
export function closedBoxAskUntil(now: number): number {
  return now + CLOSED_BOX_ASK_MS
}
