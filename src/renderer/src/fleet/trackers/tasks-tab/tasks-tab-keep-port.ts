// Forca fork (FOR-543): the store's tab closes ask here whether a tab is a workspace's fixed Tasks
// tab, which no close the person asks for removes. No imports, so the store does not load the tab
// code (and the store) while it is being built.

type CloseOptions =
  | { reason?: string; preserveWorktreeSelection?: boolean; recordClose?: string }
  | undefined

/** The workspace whose fixed Tasks tab this browser tab is, or null. Set at startup. */
let keeper: ((browserTabId: string) => string | null) | null = null
/** Workspaces whose browsers are shutting down (sleep, removal): their Tasks tab closes too. */
const released = new Set<string>()

export function setTasksTabKeeper(next: (browserTabId: string) => string | null): () => void {
  keeper = next
  return () => {
    if (keeper === next) {
      keeper = null
    }
  }
}

/**
 * True when the close must not happen. Closes the person did not ask for (cleanup, teardown, a
 * kept selection) and a shutting-down workspace's closes go through: the sidebar row opens a new
 * Tasks tab when it is clicked.
 */
export function keepsTasksTab(browserTabId: string, options?: CloseOptions): boolean {
  if (
    options?.reason === 'cleanup' ||
    options?.recordClose === 'cleanup' ||
    options?.preserveWorktreeSelection === true
  ) {
    return false
  }
  const worktreeId = keeper?.(browserTabId) ?? null
  return worktreeId !== null && !released.has(worktreeId)
}

/** The workspace's browsers shut down now; its Tasks tab may close until this task ends. */
export function releaseTasksTabsIn(worktreeId: string): void {
  released.add(worktreeId)
  queueMicrotask(() => released.delete(worktreeId))
}

/** A window move's answer for the Tasks tab: it stays in its workspace's window. */
export const TASKS_TAB_STAYS = {
  ok: false,
  code: 'invalid_target',
  message: 'The Tasks tab stays in its workspace.'
} as const

type BrowserCloseActions = {
  closeBrowserTab: (
    tabId: string,
    options?: { reason?: 'cleanup'; preserveWorktreeSelection?: boolean }
  ) => void
  shutdownWorktreeBrowsers: (
    worktreeId: string,
    options?: { preserveWorktreeSelection?: boolean; keepPairedDesktopTabs?: boolean }
  ) => void
}

/**
 * The browser slice's closes, keeping each workspace's fixed Tasks tab: a close of it the person
 * asked for does nothing, and a workspace's shutdown (sleep, removal) closes it with the rest.
 */
export function keepTasksTabs<T extends BrowserCloseActions>(actions: T): T {
  const kept: BrowserCloseActions = {
    closeBrowserTab: (tabId, options) => {
      if (!keepsTasksTab(tabId, options)) {
        actions.closeBrowserTab(tabId, options)
      }
    },
    shutdownWorktreeBrowsers: (worktreeId, options) => {
      releaseTasksTabsIn(worktreeId)
      actions.shutdownWorktreeBrowsers(worktreeId, options)
    }
  }
  return Object.assign({}, actions, kept)
}
