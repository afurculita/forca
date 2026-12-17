import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showLinkLandingChip } from './LinkLandingChip'
import type { LinkAction } from './link-actions'
import { placeInPullRequestRoom, runLinkAction, stripTabOf } from './link-action-room'
import type { LinkProfile } from './link-profile'
import type { LinkSenderClue } from './link-rules'
import { currentUrl, moveLinkTo, place, recentPlaces } from './link-moves'
import { useLinkRouting } from './link-routing-store'
import type { LinkReason } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 1–7): one link landing in a workspace, with its
 * chip. Used for outside links, Unsorted links and meeting notes.
 */

/** Where a link landed: its workspace and its tab (new or already open). */
export type Landed = { worktreeId: string; tabId: string | null }

export type LandExtra = {
  /** A review comment, failed run or error: the chip offers to hand it to an agent (step 5). */
  action?: LinkAction | null
  /** The one profile signed in to the site (step 7): a new tab opens in it. */
  profile?: LinkProfile | null
}

/**
 * Opens the page in a workspace (or shows its open tab) and says so with a chip. `reason` null
 * means no rule or clue placed it: the chip then only offers Move, so you can teach Forca. Null
 * when no tab could open.
 */
export function landIn(
  url: string,
  worktreeId: string,
  tabId: string | null,
  reason: LinkReason | null,
  before: string | null,
  sender: LinkSenderClue | null,
  extra: LandExtra = {}
): Landed | null {
  const action = extra.action ?? null
  const profile = tabId ? null : (extra.profile ?? null)
  // Step 6: a link placed in another workspace can land without leaving the screen you are on.
  const quiet =
    reason !== null &&
    before !== null &&
    before !== worktreeId &&
    useLinkRouting.getState().landing === 'quiet'
  let newTabId: string | null = null
  if (tabId) {
    if (!quiet) {
      goToWorkspaceTab(worktreeId, tabId)
    }
  } else {
    newTabId =
      openTabIn(worktreeId, url, {
        quiet,
        ...(profile
          ? {
              profile: {
                sessionProfileId: profile.sessionProfileId,
                sessionPartition: profile.sessionPartition
              }
            }
          : {})
      })?.id ?? null
    if (!newTabId) {
      return null
    }
  }
  const routing = useLinkRouting.getState()
  routing.setLastLanded(worktreeId)
  const page = newTabId ?? tabId
  const landed: Landed = { worktreeId, tabId: page }
  if (quiet && page) {
    routing.noteQuiet({
      worktreeId,
      tabId: page,
      spaceId: spaceOfWorktree(useAppStore.getState(), worktreeId),
      at: Date.now()
    })
  }
  if (newTabId && action) {
    placeInPullRequestRoom(worktreeId, newTabId, action)
  }
  const movedAway = before !== null && before !== worktreeId
  if (reason && !movedAway && !action && !profile) {
    return landed
  }
  const state = useAppStore.getState()
  const where = place(state, worktreeId)
  if (!where || (!reason && !action && !profile && !useLinkRouting.getState().smart.learn)) {
    return landed
  }
  const space = spaceOfWorktree(state, worktreeId)
  const created = newTabId
  showLinkLandingChip({
    quiet:
      quiet && page
        ? {
            onShow: () => {
              useLinkRouting.getState().seeQuiet(worktreeId)
              goToWorkspaceTab(worktreeId, page)
            }
          }
        : null,
    action:
      action && page
        ? {
            kind: action.kind,
            run: () => {
              const pageTab = stripTabOf(worktreeId, page)
              if (pageTab) {
                void runLinkAction(action, url, worktreeId, pageTab).catch(() => {})
              }
            }
          }
        : null,
    place: where,
    profileName: profile?.label ?? null,
    spaceColor: space ? (spaceLooks(space)?.color ?? null) : null,
    reason,
    backTo: before && movedAway ? place(state, before) : null,
    recent: recentPlaces(state, worktreeId, before),
    onUndo: () => {
      if (quiet && page) {
        useLinkRouting.getState().dropQuiet(page)
      }
      if (created) {
        useAppStore.getState().closeBrowserTab(created)
      }
      if (before && movedAway && !quiet) {
        activateAndRevealWorkspace(before)
      }
    },
    onMove: created
      ? (target) => {
          const address = currentUrl(worktreeId, created, url)
          useLinkRouting.getState().dropQuiet(created)
          useAppStore.getState().closeBrowserTab(created)
          moveLinkTo(target, address, url, sender)
        }
      : null
  })
  return landed
}
