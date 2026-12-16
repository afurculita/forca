import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { homeWorktreeId } from '../../spaces/space-home'
import { spaceOfWorktree } from '../../spaces/space-data'
import type { SpaceId } from '../../spaces/spaces-model'

/** Spaces whose folder pages were moved already. */
const DONE_KEY = 'forca.space-tabs-retired.v1'
/** The old pins of space tabs; pinned tabs always stayed in their own workspace. */
const OLD_PINS_KEY = 'forca.space-tab-pins.v1'

function doneSpaces(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function markDone(space: SpaceId): void {
  localStorage.setItem(DONE_KEY, JSON.stringify([...doneSpaces(), space]))
}

/**
 * Space tabs are gone. Once per space, the pages that were space tabs (the pages of the space's
 * folder workspace) move into the workspace you use in that space, as ordinary tabs that belong
 * to no chat. It waits until you are in a workspace of the space other than its folder; a space
 * that is only its folder keeps its pages there, where they are ordinary tabs already.
 */
export function moveSpaceFolderPages(space: SpaceId): void {
  localStorage.removeItem(OLD_PINS_KEY)
  const state = useAppStore.getState()
  if (!state.workspaceSessionReady || doneSpaces().includes(space)) {
    return
  }
  const homeId = homeWorktreeId(state, space)
  const pages = homeId ? (state.browserTabsByWorktree[homeId] ?? []) : []
  if (!homeId || pages.length === 0) {
    markDone(space)
    return
  }
  const target = state.activeWorktreeId
  if (!target || target === homeId || spaceOfWorktree(state, target) !== space) {
    return
  }
  markDone(space)
  let moved = 0
  for (const page of pages) {
    const created = state.createBrowserTab(target, page.url, {
      title: page.title,
      activate: false,
      sessionProfileId: page.sessionProfileId ?? null,
      browserRuntimeEnvironmentId: null
    })
    if (created) {
      state.closeBrowserTab(page.id, { preserveWorktreeSelection: true })
      moved += 1
    }
  }
  if (moved > 0) {
    const name = findWorktreeById(useAppStore.getState(), target)?.displayName ?? 'this workspace'
    toast.success(
      moved === 1
        ? `Your space tab is now a tab of ${name}.`
        : `Your ${moved} space tabs are now tabs of ${name}.`
    )
  }
}
