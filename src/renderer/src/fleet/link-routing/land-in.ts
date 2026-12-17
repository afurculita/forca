import { useAppStore } from '@/store/index'
import { getIntlLocale, translate } from '@/i18n/i18n'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showLinkLandingChip } from './LinkLandingChip'
import type { LinkAction } from './link-actions'
import { placeInPullRequestRoom, runLinkAction, stripTabOf } from './link-action-room'
import type { LinkProfile } from './link-profile'
import type { LinkRule, LinkSenderClue } from './link-rules'
import { ruleMatchText } from './link-reason-text'
import { showLearnedChip } from './LinkLearnedChip'
import { moveLinkTo, place, recentPlaces } from './link-moves'
import {
  landingOfTab,
  pageNow,
  settleLater,
  useLinkLog,
  usedSinceLanding,
  type LandingRecord
} from './link-log'
import { useLinkRouting } from './link-routing-store'
import type { LinkReason } from './link-route-types'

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
  if (!page) {
    return null
  }
  const landed: Landed = { worktreeId, tabId: page }
  if (quiet) {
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
  const landing = useLinkLog.getState().record({
    url,
    worktreeId,
    tabId: page,
    created: newTabId !== null,
    quiet,
    before,
    reason,
    sender,
    profile: profile?.label ?? null
  })
  settleLater(landing)
  // A chip only when the screen changed, the link landed quietly (which is a change of place),
  // or there is more to say (an agent action, the signed-in profile). A plain link on the screen
  // you are on gets none; its tab menu still says why (link-routing-next.md, step 2).
  const movedAway = before !== null && before !== worktreeId
  if (!movedAway && !action && !profile) {
    return landed
  }
  showLandingChip(landing, { action, late: false })
  return landed
}

/** Takes a landing back: closes the page it opened (unless you used it), and goes back. */
function undoLanding(landing: LandingRecord, late: boolean): void {
  if (landing.quiet) {
    useLinkRouting.getState().dropQuiet(landing.tabId)
  }
  if (landing.created && !usedSinceLanding(landing)) {
    useAppStore.getState().closeBrowserTab(landing.tabId)
  }
  const movedAway = landing.before !== null && landing.before !== landing.worktreeId
  if (!late && landing.before && movedAway && !landing.quiet) {
    activateAndRevealWorkspace(landing.before)
  }
  useLinkLog.getState().forget(landing.id)
}

/** Moves the page the link opened to another workspace, and Forca learns from it. */
function moveLanding(landing: LandingRecord, target: string): void {
  const page = pageNow(landing.tabId)
  useLinkRouting.getState().dropQuiet(landing.tabId)
  if (page) {
    useAppStore.getState().closeBrowserTab(landing.tabId)
  }
  const turnedOff = turnOffLearnedRule(landing, target)
  const shown = moveLinkTo(target, page?.url || landing.url, landing.url, landing.sender)
  useLinkLog.getState().forget(landing.id)
  // A new rule's receipt says more than this one; it shows only when nothing else did.
  if (turnedOff && !shown) {
    showTurnedOff(turnedOff)
  }
}

/**
 * A link a learned rule placed, moved to another space: one move against a learned rule turns it
 * off (link-routing-next.md, step 3). Your own rules stay as you made them.
 */
function turnOffLearnedRule(landing: LandingRecord, target: string): LinkRule | null {
  const reason = landing.reason
  if (reason?.clue !== 'rule' || reason.rule.source !== 'learned') {
    return null
  }
  const rule = reason.rule
  if (
    rule.target.kind === 'space' &&
    rule.target.spaceId === spaceOfWorktree(useAppStore.getState(), target)
  ) {
    return null
  }
  const routing = useLinkRouting.getState()
  const live = routing.rules.find((entry) => entry.id === rule.id && entry.enabled)
  if (!live) {
    return null
  }
  routing.updateRule(live.id, { enabled: false })
  return live
}

function showTurnedOff(rule: LinkRule): void {
  const spaceId = rule.target.kind === 'space' ? rule.target.spaceId : null
  const looks = spaceId ? spaceLooks(spaceId) : null
  showLearnedChip({
    kind: 'turned-off',
    what: ruleMatchText(translate, rule.match),
    spaceName: looks?.name ?? spaceId ?? '',
    spaceColor: looks?.color ?? null,
    onUndo: () => useLinkRouting.getState().updateRule(rule.id, { enabled: true })
  })
}

/** "From Slack · #payments, 5 minutes ago", for a chip shown again later. */
function laterText(landing: LandingRecord): string {
  const minutes = Math.round((Date.now() - landing.at) / 60_000)
  const [value, unit]: [number, Intl.RelativeTimeFormatUnit] =
    minutes < 60
      ? [minutes, 'minute']
      : minutes < 24 * 60
        ? [Math.round(minutes / 60), 'hour']
        : [Math.round(minutes / (24 * 60)), 'day']
  const ago =
    minutes < 1
      ? translate('fleet.linkRouting.justNow', 'just now')
      : new Intl.RelativeTimeFormat(getIntlLocale(), { numeric: 'auto' }).format(-value, unit)
  const sender = landing.sender
  if (!sender) {
    return translate('fleet.linkRouting.landedAgo', 'Came {{ago}}', { ago })
  }
  const from = sender.title ? `${sender.name} · ${sender.title}` : sender.name
  return translate('fleet.linkRouting.landedFrom', 'From {{from}}, {{ago}}', { from, ago })
}

/**
 * The chip for a landing: as it lands, or later from the tab's "Why did this open here?", where
 * it stays until closed and Undo shows only while it can still close an unused page.
 */
function showLandingChip(
  landing: LandingRecord,
  { action, late }: { action: LinkAction | null; late: boolean }
): void {
  const state = useAppStore.getState()
  const worktreeId = pageNow(landing.tabId)?.worktreeId ?? landing.worktreeId
  const where = place(state, worktreeId)
  if (!where) {
    return
  }
  const space = spaceOfWorktree(state, worktreeId)
  const page = landing.tabId
  const movedAway = landing.before !== null && landing.before !== worktreeId
  const canUndo = !late || (landing.created && !usedSinceLanding(landing))
  showLinkLandingChip({
    quiet:
      landing.quiet && !late
        ? {
            onShow: () => {
              useLinkRouting.getState().dropQuiet(page)
              goToWorkspaceTab(worktreeId, page)
            }
          }
        : null,
    action: action
      ? {
          kind: action.kind,
          run: () => {
            const pageTab = stripTabOf(worktreeId, page)
            if (pageTab) {
              void runLinkAction(action, landing.url, worktreeId, pageTab).catch(() => {})
            }
          }
        }
      : null,
    place: where,
    profileName: landing.profile,
    spaceColor: space ? (spaceLooks(space)?.color ?? null) : null,
    reason: landing.reason,
    backTo: landing.before && movedAway ? place(state, landing.before) : null,
    recent: recentPlaces(state, worktreeId, landing.before),
    onUndo: canUndo ? () => undoLanding(landing, late) : null,
    onMove: landing.created ? (target) => moveLanding(landing, target) : null,
    later: late ? { text: laterText(landing) } : null
  })
}

/** "Why did this open here?" for a page a link opened: its chip again, with Move and Undo. */
export function showWhyHere(tabId: string): boolean {
  const landing = landingOfTab(tabId)
  if (!landing) {
    return false
  }
  showLandingChip(landing, { action: null, late: true })
  return true
}
