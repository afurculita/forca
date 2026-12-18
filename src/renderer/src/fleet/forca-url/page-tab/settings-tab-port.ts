// Forca fork (FOR-429): the store's openSettingsPage asks here whether Settings opened as a tab.
// No imports, so the store does not load the tab code (and the store) while it is being built.

let opener: (() => boolean) | null = null

/** Set at startup by registerFleetSpaces; returns the unset. */
export function setSettingsTabOpener(next: () => boolean): () => void {
  opener = next
  return () => {
    if (opener === next) {
      opener = null
    }
  }
}

/** True when Settings opened (or was found) as a tab; false leaves the full-window page. */
export function openSettingsInTab(): boolean {
  return opener?.() ?? false
}
