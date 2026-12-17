import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { openOutsideLink, openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import type { LinkSender } from '../../../../shared/fleet/link-routing'
import {
  showHandoffChip,
  showLinkLandingChip,
  showRuleOffer,
  type LandingPlace
} from './LinkLandingChip'
import { HANDOFF_APP_NAMES, prepareLink } from './link-handoff'
import { errorAction, type LinkAction } from './link-actions'
import { placeInPullRequestRoom, runLinkAction, stripTabOf } from './link-action-room'
import {
  learnedSite,
  needsSenderTitle,
  offerKey,
  senderOffer,
  senderPlace,
  shouldOfferRule,
  type LearnedMove,
  type LinkSenderClue
} from './link-rules'
import { useLinkRouting } from './link-routing-store'
import { routeLink, type LinkReason } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 1–4): a link from another app goes where the
 * router says, else where Settings › Links says unsure links go. A chip says where and why, with
 * Undo and Move; moving the same site, or links from the same Slack channel, to the same space
 * twice offers a rule. Going to another space switches there (decided 2026-12-16).
 */

// A link waits this long for its sender's window title, only when a rule reads that title.
const TITLE_WAIT_MS = 800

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

/** A move teaches Forca; the same move twice offers a rule, for the site or the sender. */
function learnFromMove(url: string, target: string, sender: LinkSenderClue | null): void {
  const routing = useLinkRouting.getState()
  const state = useAppStore.getState()
  const site = learnedSite(url)
  const spaceId = spaceOfWorktree(state, target)
  if (!routing.smart.learn || !site || !spaceId) {
    return
  }
  const move: LearnedMove = { site, spaceId, at: Date.now() }
  if (sender) {
    move.sender = {
      app: sender.app,
      name: sender.name,
      place: senderPlace(sender.title, sender.name)
    }
  }
  routing.recordMove(move)
  const after = useLinkRouting.getState()
  const looks = spaceLooks(spaceId)
  const space = { spaceName: looks?.name ?? spaceId, spaceColor: looks?.color ?? null }
  const ruleTarget = { kind: 'space' as const, spaceId }
  if (shouldOfferRule({ ...after, site, spaceId })) {
    showRuleOffer({
      ...space,
      what: { kind: 'site', site },
      onYes: () =>
        useLinkRouting
          .getState()
          .addRules([
            { match: { kind: 'site', value: site }, target: ruleTarget, source: 'learned' }
          ]),
      onNo: () => useLinkRouting.getState().decline(offerKey(site, spaceId))
    })
    return
  }
  const offer = senderOffer({ ...after, move })
  if (offer) {
    const { app, name, place: channel } = offer
    showRuleOffer({
      ...space,
      what: { kind: 'sender', app: name, place: channel },
      onYes: () =>
        useLinkRouting.getState().addRules([
          {
            match: channel
              ? { kind: 'sender-title', app, name, value: channel }
              : { kind: 'sender-app', app, name },
            target: ruleTarget,
            source: 'learned'
          }
        ]),
      onNo: () => useLinkRouting.getState().decline(offer.key)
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
  before: string | null,
  sender: LinkSenderClue | null,
  action: LinkAction | null = null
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
  const page = newTabId ?? tabId
  showLinkLandingChip({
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
          learnFromMove(url, target, sender)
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
