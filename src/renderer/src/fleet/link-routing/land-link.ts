import { useAppStore } from '@/store/index'
import { openOutsideLink } from '../browser/sidebar-tabs/open-tabs'
import type { LinkSender } from '../../../../shared/fleet/link-routing'
import { showHandoffChip } from './LinkHandoffChip'
import { showUnsortedChip } from './LinkUnsortedChip'
import { moveUnsortedTo, place, recentPlaces } from './link-moves'
import { HANDOFF_APP_NAMES, prepareLink } from './link-handoff'
import { errorAction, type LinkAction } from './link-actions'
import { askHaikuLater, type UnsureLanding } from './link-haiku-ask'
import { openMeetingSpace } from './link-meeting-space'
import { signedInProfile } from './link-profile'
import { needsSenderTitle, type LinkSenderClue } from './link-rules'
import { landIn } from './land-in'
import { useLinkRouting } from './link-routing-store'
import type { LinkRoute } from './link-route-types'
import { routeLink } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 1–7): a link from another app goes where the
 * router says, else where Settings › Links says unsure links go (or the sidebar's Unsorted list).
 * A chip says where and why, with Undo and Move; moving the same site, or links from the same
 * Slack channel, to the same space twice offers a rule. Going to another space switches there
 * (decided 2026-12-16), unless quiet landing is on: then the tab opens there unseen and the
 * space's dock square counts it. A new tab opens in the one profile signed in to the site; a
 * meeting link also opens the project its calendar event names; Haiku may suggest a space for an
 * unsure link (step 7).
 */

// A link waits this long for its sender's window title, only when a rule reads that title.
const TITLE_WAIT_MS = 800

function siteOf(url: string): string {
  return URL.canParse(url) ? new URL(url).host : url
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
): Promise<UnsureLanding> {
  const { fallback, lastLanded } = useLinkRouting.getState()
  if (fallback === 'link-window') {
    openOutside('link-window', url)
    return null
  }
  if (fallback === 'unsorted') {
    // Step 6: kept in the sidebar's Unsorted list; nothing opens and the screen stays put.
    const id = useLinkRouting.getState().addUnsorted({ url, sender: sender ? { ...sender } : null })
    // Nothing opens, so a chip says where the link went (step 2 of link-routing-next.md).
    const state = useAppStore.getState()
    showUnsortedChip({
      site: siteOf(url),
      here: before ? place(state, before) : null,
      recent: recentPlaces(state, before, null),
      onOpenHere: () => void openUnsortedHere(id),
      onMove: (target) => moveUnsortedTo(id, target)
    })
    return { kind: 'unsorted', id }
  }
  const profile = await signedInProfile(url)
  const state = useAppStore.getState()
  const last = lastLanded ? state.getKnownWorktreeById(lastLanded) : null
  if (fallback === 'last-link' && last && !last.isArchived) {
    const landed = landIn(url, last.id, null, { clue: 'last-link' }, before, sender, {
      action,
      profile
    })
    if (landed) {
      return { kind: 'tab', ...landed }
    }
  }
  const landed = before
    ? landIn(url, before, null, null, before, sender, { action, profile })
    : null
  if (landed) {
    return { kind: 'tab', ...landed }
  }
  await openOutsideLink(url)
  return null
}

/** An Unsorted link, opened in the workspace on screen; its tab menu can still teach Forca. */
export async function openUnsortedHere(id: string): Promise<void> {
  const link = useLinkRouting.getState().unsorted.find((entry) => entry.id === id)
  if (!link) {
    return
  }
  useLinkRouting.getState().removeUnsorted(id)
  const active = useAppStore.getState().activeWorktreeId
  const profile = await signedInProfile(link.url)
  const extra = { action: errorAction(link.url), profile }
  if (active && landIn(link.url, active, null, null, active, link.sender, extra)) {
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
/** A meeting or design link handed to its Mac app, or a Meet call sent to your other browser. */
async function handLinkOff(url: string, route: Exclude<LinkRoute, { kind: 'tab' }>): Promise<void> {
  if (route.kind === 'app') {
    const opened = await window.api.fleet?.linkRouting.openAppLink(route.appUrl).catch(() => false)
    if (!opened) {
      // The app said no: open the page where you are.
      await openOutsideLink(url)
      return
    }
    showHandoffChip({
      appName: HANDOFF_APP_NAMES[route.app],
      reason: route.reason,
      onOpenHere: () => void openOutsideLink(url)
    })
  } else {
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
  }
  // A call whose calendar event names a project opens that project too (step 7).
  if (route.reason.clue === 'meeting' || (route.kind === 'app' && route.app === 'zoom')) {
    void openMeetingSpace(url).catch(() => {})
  }
}

// The link now landing; the next one waits for it.
let landing: Promise<unknown> = Promise.resolve()
const QUEUE_WAIT_MS = 5000

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * A link from another app: cleaned (step 4), then placed by rules and clues. A Zoom, Figma or
 * Slack link opens in its app, a Meet call in your other browser, each with a chip that can open
 * it here instead.
 */
export function landOutsideLink(arrived: string, sender: LinkSender | null = null): Promise<void> {
  // One at a time, in the order they came: a quick second link must not land first, and the
  // first must see the screen as it was. A stuck link holds the next one back only so long.
  const previous = landing
  const next = Promise.race([previous, wait(QUEUE_WAIT_MS)]).then(() => landOne(arrived, sender))
  landing = next.catch(() => undefined)
  return next
}

async function landOne(arrived: string, sender: LinkSender | null): Promise<void> {
  const before = useAppStore.getState().activeWorktreeId
  const clue = await senderClue(sender)
  const url = await prepareLink(arrived, useLinkRouting.getState().smart).catch(() => arrived)
  const route = await routeLink(url, undefined, clue).catch(() => null)
  // An error tracker's link offers a new chat wherever it lands.
  const fromError = errorAction(url)
  if (!route) {
    const landed = await landUnsure(url, before, clue, fromError)
    askHaikuLater(url, landed, clue)
    return
  }
  if (route.kind !== 'tab') {
    await handLinkOff(url, route)
    return
  }
  const action = route.action ?? fromError
  const profile = route.tabId ? null : await signedInProfile(url)
  const extra = { action, profile }
  if (!landIn(url, route.worktreeId, route.tabId, route.reason, before, clue, extra)) {
    await openOutsideLink(url)
  }
}
