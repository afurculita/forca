import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { openOutsideLink, openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import type { LinkSender } from '../../../../shared/fleet/link-routing'
import { showHandoffChip, showLinkLandingChip } from './LinkLandingChip'
import { HANDOFF_APP_NAMES, prepareLink } from './link-handoff'
import { errorAction, type LinkAction } from './link-actions'
import { placeInPullRequestRoom, runLinkAction, stripTabOf } from './link-action-room'
import { needsSenderTitle, type LinkSenderClue } from './link-rules'
import { currentUrl, moveLinkTo, place, recentPlaces } from './link-moves'
import { useLinkRouting } from './link-routing-store'
import { routeLink, type LinkReason } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 1–6): a link from another app goes where the
 * router says, else where Settings › Links says unsure links go (or the sidebar's Unsorted list). A chip says where and why, with
 * Undo and Move; moving the same site, or links from the same Slack channel, to the same space
 * twice offers a rule. Going to another space switches there (decided 2026-12-16), unless
 * quiet landing is on: then the tab opens there unseen and the space's dock square counts it.
 */

// A link waits this long for its sender's window title, only when a rule reads that title.
const TITLE_WAIT_MS = 800

/**
 * Opens the page in a workspace (or shows its open tab) and says so with a chip. `reason` null
 * means no rule or clue placed it: the chip then only offers Move, so you can teach Forca.
 */
function landIn(
  url: string,
  worktreeId: string,
  tabId: string | null,
  reason: LinkReason | null,
  before: string | null,
  sender: LinkSenderClue | null,
  action: LinkAction | null = null
): boolean {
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
    newTabId = openTabIn(worktreeId, url, { quiet })?.id ?? null
    if (!newTabId) {
      return false
    }
  }
  const routing = useLinkRouting.getState()
  routing.setLastLanded(worktreeId)
  const page = newTabId ?? tabId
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
  if (reason && !movedAway && !action) {
    return true
  }
  const state = useAppStore.getState()
  const landed = place(state, worktreeId)
  if (!landed || (!reason && !action && !useLinkRouting.getState().smart.learn)) {
    return true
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
    place: landed,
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
  return true
}

function openOutside(kind: 'link-window' | 'system-browser', url: string): void {
  const api = window.api.fleet?.linkRouting
  void (kind === 'link-window' ? api?.openLinkWindow(url) : api?.openInSystemBrowser(url))
}

/** No rule or clue: Settings › Links says where unsure links go. */
async function landUnsure(
  url: string,
  before: string | null,
  sender: LinkSenderClue | null,
  action: LinkAction | null
): Promise<void> {
  const { fallback, lastLanded } = useLinkRouting.getState()
  if (fallback === 'link-window') {
    openOutside('link-window', url)
    return
  }
  if (fallback === 'unsorted') {
    // Step 6: kept in the sidebar's Unsorted list; nothing opens and the screen stays put.
    useLinkRouting.getState().addUnsorted({ url, sender: sender ? { ...sender } : null })
    return
  }
  const state = useAppStore.getState()
  const last = lastLanded ? state.getKnownWorktreeById(lastLanded) : null
  if (fallback === 'last-link' && last && !last.isArchived) {
    if (landIn(url, last.id, null, { clue: 'last-link' }, before, sender, action)) {
      return
    }
  }
  if (before && landIn(url, before, null, null, before, sender, action)) {
    return
  }
  await openOutsideLink(url)
}

/** An Unsorted link, opened in the workspace on screen; its chip offers Move, to teach Forca. */
export async function openUnsortedHere(id: string): Promise<void> {
  const link = useLinkRouting.getState().unsorted.find((entry) => entry.id === id)
  if (!link) {
    return
  }
  useLinkRouting.getState().removeUnsorted(id)
  const active = useAppStore.getState().activeWorktreeId
  if (active && landIn(link.url, active, null, null, active, link.sender, errorAction(link.url))) {
    return
  }
  await openOutsideLink(link.url)
}

/**
 * The sender as a clue. Its window title is asked for at once; the link waits for it only when a
 * rule reads this app's title, else it fills in later for learning from a Move.
 */
async function senderClue(sender: LinkSender | null): Promise<LinkSenderClue | null> {
  const routing = useLinkRouting.getState()
  if (!sender || !routing.smart.sender) {
    return null
  }
  routing.noteSender({ app: sender.bundleId, name: sender.name })
  const clue: LinkSenderClue = { app: sender.bundleId, name: sender.name, title: null }
  const title = (
    window.api.fleet?.linkRouting.senderTitle(sender.arrivalId) ?? Promise.resolve(null)
  )
    .catch(() => null)
    .then((read) => {
      clue.title = read
      return read
    })
  if (needsSenderTitle(routing.rules, clue.app)) {
    await Promise.race([title, new Promise((resolve) => setTimeout(resolve, TITLE_WAIT_MS))])
  }
  return clue
}

/**
 * A link from another app: cleaned (step 4), then placed by rules and clues. A Zoom, Figma or
 * Slack link opens in its app, a Meet call in your other browser, each with a chip that can open
 * it here instead.
 */
export async function landOutsideLink(
  arrived: string,
  sender: LinkSender | null = null
): Promise<void> {
  const before = useAppStore.getState().activeWorktreeId
  const clue = await senderClue(sender)
  const url = await prepareLink(arrived, useLinkRouting.getState().smart).catch(() => arrived)
  const route = await routeLink(url, undefined, clue).catch(() => null)
  // An error tracker's link offers a new chat wherever it lands.
  const fromError = errorAction(url)
  if (!route) {
    await landUnsure(url, before, clue, fromError)
    return
  }
  if (route.kind === 'app') {
    const opened = await window.api.fleet?.linkRouting.openAppLink(route.appUrl).catch(() => false)
    if (opened) {
      showHandoffChip({
        appName: HANDOFF_APP_NAMES[route.app],
        reason: route.reason,
        onOpenHere: () => void openOutsideLink(url)
      })
      return
    }
    // The app said no: open the page where you are.
    await openOutsideLink(url)
    return
  }
  if (route.kind !== 'tab') {
    if (route.kind === 'on-screen') {
      await openOutsideLink(url)
    } else {
      openOutside(route.kind, url)
    }
    if (route.reason.clue === 'meeting') {
      showHandoffChip({
        appName: null,
        reason: route.reason,
        onOpenHere: () => void openOutsideLink(url)
      })
    }
    return
  }
  const action = route.action ?? fromError
  if (!landIn(url, route.worktreeId, route.tabId, route.reason, before, clue, action)) {
    await openOutsideLink(url)
  }
}
