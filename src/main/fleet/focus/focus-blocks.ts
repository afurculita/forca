// Forca fork: pages of sites a focus rule blocks right now never load (fleet/plans/focus-tools.md,
// step 2). The renderer works out the list; this answers each browser request against it. A
// cancelled page shows upstream's load failure, which the renderer covers with the focus card.
import { focusSiteMatches, normalizeFocusSite } from '../../../shared/fleet/focus/focus-sites'

let blockedSites: readonly string[] = []
let onChange: (() => void) | null = null

/** The ad blocker listens here, so it holds browser requests while any site is blocked. */
export function onFocusBlocksChanged(listener: () => void): void {
  onChange = listener
}

/** True when it changed. */
export function setFocusBlockedSites(raw: unknown): boolean {
  const next = Array.isArray(raw)
    ? [
        ...new Set(
          raw
            .filter((site): site is string => typeof site === 'string')
            .slice(0, 500)
            .map((site) => normalizeFocusSite(site))
            .filter((site): site is string => site !== null)
        )
      ].sort()
    : []
  if (next.join('\n') === blockedSites.join('\n')) {
    return false
  }
  blockedSites = next
  onChange?.()
  return true
}

export function focusBlocksActive(): boolean {
  return blockedSites.length > 0
}

/** Cancels a page (not its parts) of a blocked site; null lets the next check decide. */
export function decideFocusRequest(details: {
  resourceType?: string
  url: string
}): Electron.CallbackResponse | null {
  if (details.resourceType !== 'mainFrame' || blockedSites.length === 0) {
    return null
  }
  return blockedSites.some((site) => focusSiteMatches(site, details.url)) ? { cancel: true } : null
}
