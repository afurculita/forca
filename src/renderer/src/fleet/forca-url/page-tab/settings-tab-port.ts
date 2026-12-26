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

/** What openTaskPage was asked to show; the opener decides whether the Tasks tab shows it. */
export type TasksTabRequest = { readonly taskSource?: string }

let tasksOpener: ((requested: TasksTabRequest, keys: number) => boolean) | null = null

/**
 * FOR-431, FOR-543: the same for the store's openTaskPage(), the rail's and sidebar's "open
 * Tasks", and any open of Forca's own (fleet) tasks.
 */
export function setTasksTabOpener(
  next: (requested: TasksTabRequest, keys: number) => boolean
): () => void {
  tasksOpener = next
  return () => {
    if (tasksOpener === next) {
      tasksOpener = null
    }
  }
}

/** True when Tasks opened (or was found) as a tab; false leaves the full-window page. */
export function openTasksInTab(requested: TasksTabRequest = {}): boolean {
  return tasksOpener?.(requested, Object.keys(requested).length) ?? false
}
