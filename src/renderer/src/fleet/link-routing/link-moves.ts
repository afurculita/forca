import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showRuleOffer } from './LinkLandingChip'
import type { LandingPlace } from './LinkMoveMenu'
import { translate } from '@/i18n/i18n'
import { showLearnedChip } from './LinkLearnedChip'
import {
  isNarrowSite,
  learnedSite,
  offerKey,
  senderOffer,
  senderPlace,
  shouldOfferRule,
  type LearnedMove,
  type LinkRuleMatch,
  type LinkSenderClue
} from './link-rules'
import { useLinkRouting } from './link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 2–6; link-routing-next.md, step 3): where a
 * link can be moved to, and what a move teaches. Used by the landing chip's Move and the sidebar's Unsorted list.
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

export function recentPlaces(
  state: AppState,
  landed: string | null,
  before: string | null
): LandingPlace[] {
  return Object.values(selectWorktreesByRepo(state) ?? {})
    .flat()
    .filter((worktree) => !worktree.isArchived && worktree.id !== landed && worktree.id !== before)
    .sort((a, b) => b.lastActivityAt - a.lastActivityAt)
    .slice(0, MOVE_RECENT)
    .map((worktree) => place(state, worktree.id))
    .filter((entry): entry is LandingPlace => entry !== null)
}

/** The page's address now (it may have redirected), else the link as it came. */
export function currentUrl(worktreeId: string, tabId: string, fallback: string): string {
  const tabs = useAppStore.getState().browserTabsByWorktree[worktreeId] ?? []
  return tabs.find((tab) => tab.id === tabId)?.url || fallback
}

type SpaceLooks = { spaceName: string; spaceColor: string | null }

/** The same links, for two rules: a learned rule turned off is replaced, not stacked. */
function sameLinks(a: LinkRuleMatch, b: LinkRuleMatch): boolean {
  if (a.kind === 'site' && b.kind === 'site') {
    return a.value === b.value
  }
  if (a.kind === 'sender-title' && b.kind === 'sender-title') {
    return a.app === b.app && a.value.toLowerCase() === b.value.toLowerCase()
  }
  return false
}

/**
 * Makes a narrow rule by itself (link-routing-next.md, step 3, founder yes 2026-12-17) and says so
 * with a receipt. Undo removes it and Forca does not learn it again.
 */
function learnRule(
  match: LinkRuleMatch,
  spaceId: string,
  key: string,
  what: string,
  space: SpaceLooks
): void {
  const routing = useLinkRouting.getState()
  for (const old of routing.rules) {
    if (old.source === 'learned' && !old.enabled && sameLinks(old.match, match)) {
      routing.removeRule(old.id)
    }
  }
  const [rule] = routing.addRules([
    { match, target: { kind: 'space', spaceId }, source: 'learned' }
  ])
  showLearnedChip({
    kind: 'learned',
    what,
    ...space,
    onUndo: () => {
      const after = useLinkRouting.getState()
      if (rule) {
        after.removeRule(rule.id)
      }
      after.decline(key)
    }
  })
}

/**
 * A move teaches Forca. The same move twice in a row makes a rule: by itself for a team's path
 * (`linear.app/acme`) or a channel; with a Yes/No offer for a whole site or a whole app, which
 * cover too much to guess. True when it showed a chip.
 */
function learnFromMove(url: string, target: string, sender: LinkSenderClue | null): boolean {
  const routing = useLinkRouting.getState()
  const state = useAppStore.getState()
  const site = learnedSite(url)
  const spaceId = spaceOfWorktree(state, target)
  if (!routing.smart.learn || !site || !spaceId) {
    return false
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
    const key = offerKey(site, spaceId)
    if (isNarrowSite(site)) {
      learnRule({ kind: 'site', value: site }, spaceId, key, site, space)
      return true
    }
    showRuleOffer({
      ...space,
      what: { kind: 'site', site },
      onYes: () =>
        useLinkRouting
          .getState()
          .addRules([
            { match: { kind: 'site', value: site }, target: ruleTarget, source: 'learned' }
          ]),
      onNo: () => useLinkRouting.getState().decline(key)
    })
    return true
  }
  const offer = senderOffer({ ...after, move })
  if (!offer) {
    return false
  }
  const { app, name, place: channel } = offer
  if (channel) {
    const what = translate('fleet.linkRouting.learned.sender', '{{place}} in {{app}}', {
      place: channel,
      app: name
    })
    learnRule({ kind: 'sender-title', app, name, value: channel }, spaceId, offer.key, what, space)
    return true
  }
  showRuleOffer({
    ...space,
    what: { kind: 'sender', app: name, place: null },
    onYes: () =>
      useLinkRouting
        .getState()
        .addRules([
          { match: { kind: 'sender-app', app, name }, target: ruleTarget, source: 'learned' }
        ]),
    onNo: () => useLinkRouting.getState().decline(offer.key)
  })
  return true
}

/**
 * You moved a link (from its chip or the Unsorted list): it opens there and Forca learns. With
 * quiet landing on, a move to another workspace stays quiet too.
 */
export function moveLinkTo(
  target: string,
  address: string,
  url: string,
  sender: LinkSenderClue | null
): boolean {
  const routing = useLinkRouting.getState()
  const active = useAppStore.getState().activeWorktreeId
  const quiet = routing.landing === 'quiet' && active !== null && active !== target
  const tab = openTabIn(target, address, { quiet })
  routing.setLastLanded(target)
  if (quiet && tab) {
    routing.noteQuiet({
      worktreeId: target,
      tabId: tab.id,
      spaceId: spaceOfWorktree(useAppStore.getState(), target),
      at: Date.now()
    })
  }
  return learnFromMove(url, target, sender)
}

/** An Unsorted link, moved to a workspace you picked: Forca learns as from a chip's Move. */
export function moveUnsortedTo(id: string, target: string): void {
  const link = useLinkRouting.getState().unsorted.find((entry) => entry.id === id)
  if (!link) {
    return
  }
  useLinkRouting.getState().removeUnsorted(id)
  moveLinkTo(target, link.url, link.url, link.sender)
}
