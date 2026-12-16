import type { SharedTab, TabOwnersByWorkspace } from './tab-owner-model'

/**
 * Forca fork (fleet/plans/shared-tabs.md, step 7): sets or clears (null) the pane each shared tab
 * goes back to. Tabs that are no longer shared are left out.
 */
export function setSharedHomes(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  homes: Readonly<Record<string, string | null>>
): TabOwnersByWorkspace {
  const current = state[worktreeId]
  if (!current) {
    return state
  }
  let shared: Record<string, SharedTab> | null = null
  for (const [tabId, home] of Object.entries(homes)) {
    const entry = current.shared[tabId]
    if (!entry || (entry.home ?? null) === home) {
      continue
    }
    const { home: _old, ...rest } = entry
    shared ??= { ...current.shared }
    shared[tabId] = home ? { ...rest, home } : rest
  }
  return shared ? { ...state, [worktreeId]: { ...current, shared } } : state
}
