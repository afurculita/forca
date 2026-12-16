import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { openOutsideLink, openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showLinkLandingChip, showRuleOffer, type LandingPlace } from './LinkLandingChip'
import { learnedSite, shouldOfferRule } from './link-rules'
import { useLinkRouting } from './link-routing-store'
import { routeLink, type LinkReason } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 1–2): a link from another app goes where the
 * router says, else where Settings › Links says unsure links go. A chip says where and why, with
 * Undo and Move; moving the same site to the same space twice offers a rule. Going to another
 * space switches there (decided 2026-12-16).
 */

// How many recent workspaces Move offers after "Back to …".
const MOVE_RECENT = 5

/** A workspace's name and its space's name, for the chip and Try a link. */
export function place(state: AppState, worktreeId: string): LandingPlace | null {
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

function recentPlaces(state: AppState, landed: string, before: string | null): LandingPlace[] {
  return Object.values(selectWorktreesByRepo(state) ?? {})
    .flat()
    .filter((worktree) => !worktree.isArchived && worktree.id !== landed && worktree.id !== before)
    .sort((a, b) => b.lastActivityAt - a.lastActivityAt)
    .slice(0, MOVE_RECENT)
    .map((worktree) => place(state, worktree.id))
    .filter((entry): entry is LandingPlace => entry !== null)
}

/** The page's address now (it may have redirected), else the link as it came. */
function currentUrl(worktreeId: string, tabId: string, fallback: string): string {
  const tabs = useAppStore.getState().browserTabsByWorktree[worktreeId] ?? []
  return tabs.find((tab) => tab.id === tabId)?.url || fallback
}

/** A move teaches Forca; the same move twice offers a rule. */
function learnFromMove(url: string, target: string): void {
  const routing = useLinkRouting.getState()
  const state = useAppStore.getState()
  const site = learnedSite(url)
  const spaceId = spaceOfWorktree(state, target)
  if (!routing.smart.learn || !site || !spaceId) {
    return
  }
  routing.recordMove({ site, spaceId, at: Date.now() })
  const after = useLinkRouting.getState()
  if (shouldOfferRule({ ...after, site, spaceId })) {
    const looks = spaceLooks(spaceId)
    showRuleOffer({
      site,
      spaceName: looks?.name ?? spaceId,
      spaceColor: looks?.color ?? null,
      onYes: () =>
        useLinkRouting
          .getState()
          .addRules([
            {
              match: { kind: 'site', value: site },
              target: { kind: 'space', spaceId },
              source: 'learned'
            }
          ]),
      onNo: () => useLinkRouting.getState().decline(site, spaceId)
    })
  }
}

/**
 * Opens the page in a workspace (or shows its open tab) and says so with a chip. `reason` null
 * means no rule or clue placed it: the chip then only offers Move, so you can teach Forca.
 */
function landIn(
  url: string,
  worktreeId: string,
  tabId: string | null,
  reason: LinkReason | null,
  before: string | null
): boolean {
  let newTabId: string | null = null
  if (tabId) {
    goToWorkspaceTab(worktreeId, tabId)
  } else {
    newTabId = openTabIn(worktreeId, url)?.id ?? null
    if (!newTabId) {
      return false
    }
  }
  useLinkRouting.getState().setLastLanded(worktreeId)
  const movedAway = before !== null && before !== worktreeId
  if (reason && !movedAway) {
    return true
  }
  const state = useAppStore.getState()
  const landed = place(state, worktreeId)
  if (!landed || (!reason && !useLinkRouting.getState().smart.learn)) {
    return true
  }
  const space = spaceOfWorktree(state, worktreeId)
  const created = newTabId
  showLinkLandingChip({
    place: landed,
    spaceColor: space ? (spaceLooks(space)?.color ?? null) : null,
    reason,
    backTo: before && movedAway ? place(state, before) : null,
    recent: recentPlaces(state, worktreeId, before),
    onUndo: () => {
      if (created) {
        useAppStore.getState().closeBrowserTab(created)
      }
      if (before && movedAway) {
        activateAndRevealWorkspace(before)
      }
    },
    onMove: created
      ? (target) => {
          const address = currentUrl(worktreeId, created, url)
          useAppStore.getState().closeBrowserTab(created)
          openTabIn(target, address)
          useLinkRouting.getState().setLastLanded(target)
          learnFromMove(url, target)
        }
      : null
  })
  return true
}

function openOutside(kind: 'link-window' | 'system-browser', url: string): void {
  const api = window.api.fleet?.linkRouting
  void (kind === 'link-window' ? api?.openLinkWindow(url) : api?.openInSystemBrowser(url))
}

/** No rule or clue: Settings › Links says where unsure links go. */
async function landUnsure(url: string, before: string | null): Promise<void> {
  const { fallback, lastLanded } = useLinkRouting.getState()
  if (fallback === 'link-window') {
    openOutside('link-window', url)
    return
  }
  const state = useAppStore.getState()
  const last = lastLanded ? state.getKnownWorktreeById(lastLanded) : null
  if (fallback === 'last-link' && last && !last.isArchived) {
    if (landIn(url, last.id, null, { clue: 'last-link' }, before)) {
      return
    }
  }
  if (before && landIn(url, before, null, null, before)) {
    return
  }
  await openOutsideLink(url)
}

export async function landOutsideLink(url: string): Promise<void> {
  const before = useAppStore.getState().activeWorktreeId
  const route = await routeLink(url).catch(() => null)
  if (!route) {
    await landUnsure(url, before)
    return
  }
  if (route.kind !== 'tab') {
    if (route.kind === 'on-screen') {
      await openOutsideLink(url)
    } else {
      openOutside(route.kind, url)
    }
    return
  }
  if (!landIn(url, route.worktreeId, route.tabId, route.reason, before)) {
    await openOutsideLink(url)
  }
}
