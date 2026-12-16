import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { openOutsideLink, openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showLinkLandingChip, type LandingPlace } from './LinkLandingChip'
import { routeLink, type LinkRoute } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, step 1): a link from another app goes where the
 * router says, else to the workspace on screen as before. When it lands somewhere else, a chip
 * says where and why, with Undo and Move. Going to another space switches there (decided
 * 2026-12-16).
 */

// How many recent workspaces Move offers after "Back to …".
const MOVE_RECENT = 5

function place(state: AppState, worktreeId: string): LandingPlace | null {
  const worktree = state.getKnownWorktreeById(worktreeId)
  if (!worktree) {
    return null
  }
  const space = spaceOfWorktree(state, worktreeId)
  return {
    worktreeId,
    name: resolveWorktreeDisplayName(worktree),
    spaceName: space ? (spaceLooks(space)?.name ?? null) : null
  }
}

function moveTargets(state: AppState, landed: string, before: string): LandingPlace[] {
  const recent = Object.values(selectWorktreesByRepo(state) ?? {})
    .flat()
    .filter((worktree) => !worktree.isArchived && worktree.id !== landed && worktree.id !== before)
    .sort((a, b) => b.lastActivityAt - a.lastActivityAt)
    .slice(0, MOVE_RECENT)
    .map((worktree) => worktree.id)
  return [before, ...recent]
    .map((id) => place(state, id))
    .filter((entry): entry is LandingPlace => entry !== null)
}

/** The page's address now (it may have redirected), else the link as it came. */
function currentUrl(worktreeId: string, tabId: string, fallback: string): string {
  const tabs = useAppStore.getState().browserTabsByWorktree[worktreeId] ?? []
  return tabs.find((tab) => tab.id === tabId)?.url || fallback
}

/** Shows the open tab, or opens a new one. The new tab's id, null when none was made, false on failure. */
function show(url: string, route: LinkRoute): string | null | false {
  if (route.tabId) {
    goToWorkspaceTab(route.worktreeId, route.tabId)
    return null
  }
  return openTabIn(route.worktreeId, url)?.id ?? false
}

function land(url: string, route: LinkRoute, before: string | null): boolean {
  const newTabId = show(url, route)
  if (newTabId === false) {
    return false
  }
  if (!before || before === route.worktreeId) {
    return true
  }
  const state = useAppStore.getState()
  const landed = place(state, route.worktreeId)
  if (!landed) {
    return true
  }
  const space = spaceOfWorktree(state, route.worktreeId)
  const closeNewTab = (): void => {
    if (newTabId) {
      useAppStore.getState().closeBrowserTab(newTabId)
    }
  }
  showLinkLandingChip({
    place: landed,
    spaceColor: space ? (spaceLooks(space)?.color ?? null) : null,
    reason: route.reason,
    moveTargets: moveTargets(state, route.worktreeId, before),
    onUndo: () => {
      closeNewTab()
      activateAndRevealWorkspace(before)
    },
    onMove: newTabId
      ? (target) => {
          const address = currentUrl(route.worktreeId, newTabId, url)
          closeNewTab()
          openTabIn(target, address)
        }
      : null
  })
  return true
}

export async function landOutsideLink(url: string): Promise<void> {
  const before = useAppStore.getState().activeWorktreeId
  const route = await routeLink(url).catch(() => null)
  if (route && land(url, route, before)) {
    return
  }
  await openOutsideLink(url)
}
