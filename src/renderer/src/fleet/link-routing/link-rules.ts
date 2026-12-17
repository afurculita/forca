import { addressKey } from './same-address'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 2–3): rules you write, import from Arc, or accept
 * when Forca offers one. A rule matches the address, or the app that sent the link and its window
 * title. Pure, so matching and the offers are easy to test.
 */

/** Who sent an outside link: the app's bundle id and name, and its window title when readable. */
export type LinkSenderClue = { app: string; name: string; title: string | null }

export type LinkRuleMatch =
  /** The site and its subdomains, optionally with a path start: `linear.app/acme`. */
  | { kind: 'site'; value: string }
  /** Any part of the address, ignoring case (Arc's "contains"). */
  | { kind: 'contains'; value: string }
  /** The whole address, ignoring a `#part` and a trailing slash (Arc's "is equal to"). */
  | { kind: 'exact'; value: string }
  /** Any link sent from this app (by bundle id; `name` is for showing). */
  | { kind: 'sender-app'; app: string; name: string }
  /** Links sent from this app while its front window's title contains `value` (a channel). */
  | { kind: 'sender-title'; app: string; name: string; value: string }

export type LinkRuleTarget =
  | { kind: 'space'; spaceId: string }
  /** Stays on the workspace on screen; no smart clue moves it. */
  | { kind: 'on-screen' }
  | { kind: 'link-window' }
  | { kind: 'system-browser' }

export type LinkRule = {
  id: string
  enabled: boolean
  match: LinkRuleMatch
  target: LinkRuleTarget
  /** How the rule was made, shown as a small label. */
  source: 'manual' | 'learned' | 'arc'
  /** How many links this rule placed; shown on the Links page. */
  uses?: number
}

function parse(href: string): URL | null {
  try {
    const url = new URL(href)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

/** `linear.app/acme` or `https://linear.app/acme/` → host `linear.app`, path `/acme`. */
function siteParts(value: string): { host: string; path: string } | null {
  const withScheme = /^[a-z]+:\/\//i.test(value) ? value : `https://${value}`
  const url = parse(withScheme.trim())
  if (!url) {
    return null
  }
  return {
    host: url.hostname.toLowerCase().replace(/^www\./, ''),
    path: url.pathname.replace(/\/+$/, '').toLowerCase()
  }
}

export function ruleMatches(
  match: LinkRuleMatch,
  href: string,
  sender: LinkSenderClue | null = null
): boolean {
  const url = parse(href)
  if (!url) {
    return false
  }
  if (match.kind === 'sender-app') {
    return sender?.app === match.app
  }
  const value = match.value.trim()
  if (!value) {
    return false
  }
  switch (match.kind) {
    case 'sender-title':
      return (
        sender?.app === match.app &&
        sender.title !== null &&
        sender.title.toLowerCase().includes(value.toLowerCase())
      )
    case 'contains':
      return url.href.toLowerCase().includes(value.toLowerCase())
    case 'exact':
      return addressKey(url.href) === addressKey(value)
    case 'site': {
      const site = siteParts(value)
      if (!site) {
        return false
      }
      const host = url.hostname.toLowerCase().replace(/^www\./, '')
      const path = url.pathname.toLowerCase()
      return (
        (host === site.host || host.endsWith(`.${site.host}`)) &&
        (!site.path || path === site.path || path.startsWith(`${site.path}/`))
      )
    }
  }
}

/** Rules in order; the first one that is on and matches wins. */
export function firstMatchingRule(
  rules: readonly LinkRule[],
  href: string,
  sender: LinkSenderClue | null = null
): LinkRule | null {
  return rules.find((rule) => rule.enabled && ruleMatches(rule.match, href, sender)) ?? null
}

/** An enabled rule reads this app's window title, so routing should wait for the title. */
export function needsSenderTitle(rules: readonly LinkRule[], app: string): boolean {
  return rules.some(
    (rule) => rule.enabled && rule.match.kind === 'sender-title' && rule.match.app === app
  )
}

// Title parts like "(3)" unread counts or a leading "*" say nothing about the place.
const TITLE_NOISE = /^(?:\(\d+\)|\*|•)\s*/

/**
 * The place inside the sending app, from its window title: `payments (Channel) - Acme - Slack`
 * gives `payments (Channel)`. The app's own name is dropped. Null when nothing is left.
 */
export function senderPlace(title: string | null, appName: string): string | null {
  if (!title) {
    return null
  }
  const app = appName.trim().toLowerCase()
  const place = title
    .split(/\s+[-–—|]\s+/)
    .map((part) => part.replace(TITLE_NOISE, '').trim())
    .find((part) => part && part.toLowerCase() !== app)
  return place ? place.slice(0, 80) : null
}

// Sites where the first path part names the team or account, so a rule should keep it.
const TEAM_IN_PATH = new Set([
  'linear.app',
  'github.com',
  'gitlab.com',
  'notion.so',
  'vercel.com',
  'figma.com',
  'app.clickup.com',
  'bitbucket.org'
])

/** What a learned rule matches: the site, plus the team for sites that put it in the path. */
export function learnedSite(href: string): string | null {
  const url = parse(href)
  if (!url) {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  const team = url.pathname.split('/').find(Boolean)
  return TEAM_IN_PATH.has(host) && team ? `${host}/${team.toLowerCase()}` : host
}

export type LearnedMove = {
  site: string
  spaceId: string
  at: number
  /** The app that sent the link, and the place in it (a channel) when its title was readable. */
  sender?: { app: string; name: string; place: string | null }
}

// Moves kept to learn from; older ones drop off.
export const MAX_MOVES = 200
// The same move this many times makes Forca offer a rule.
export const MOVES_BEFORE_OFFER = 2

/**
 * How many moves of one kind, newest first, went to this space before one went elsewhere. A move
 * the other way resets it, so a correction is never outvoted by older moves.
 */
export function movesInARow(
  moves: readonly LearnedMove[],
  sameKind: (move: LearnedMove) => boolean,
  spaceId: string
): number {
  let run = 0
  for (let index = moves.length - 1; index >= 0; index--) {
    const move = moves[index]
    if (!move || !sameKind(move)) {
      continue
    }
    if (move.spaceId !== spaceId) {
      break
    }
    run += 1
  }
  return run
}

/**
 * A site narrow enough for Forca to learn by itself: it names a team (`linear.app/acme`). A bare
 * host such as `docs.google.com` covers too much, so Forca asks first.
 */
export function isNarrowSite(site: string): boolean {
  return site.includes('/')
}

export function offerKey(site: string, spaceId: string): string {
  return `${site} → ${spaceId}`
}

/**
 * After a move: offer "Always send <site> to <space>?" when the same move happened before, no rule
 * already covers the site, and the user did not say No to this offer.
 */
export function shouldOfferRule(args: {
  moves: readonly LearnedMove[]
  rules: readonly LinkRule[]
  declined: readonly string[]
  site: string
  spaceId: string
}): boolean {
  const { moves, rules, declined, site, spaceId } = args
  if (declined.includes(offerKey(site, spaceId))) {
    return false
  }
  // A rule turned off (by a move against it) does not block learning a new place.
  if (
    rules.some((rule) => rule.enabled && rule.match.kind === 'site' && rule.match.value === site)
  ) {
    return false
  }
  return movesInARow(moves, (move) => move.site === site, spaceId) >= MOVES_BEFORE_OFFER
}

// An app-wide offer ("every link from Mail") needs more moves, and none of them elsewhere.
export const APP_MOVES_BEFORE_OFFER = 3

export type SenderOffer = {
  app: string
  name: string
  /** The channel or window the links came from; null offers the whole app. */
  place: string | null
  key: string
}

export function senderOfferKey(app: string, place: string | null, spaceId: string): string {
  return `sender:${app}${place ? `:${place}` : ''} → ${spaceId}`
}

/**
 * After a move of a link another app sent: offer "Always send links from <place> in <app>?" when
 * two links from that place went to the same space. Without a title, the whole app is offered
 * after three moves, all to that space. Never when a rule covers it or the user said No.
 */
export function senderOffer(args: {
  moves: readonly LearnedMove[]
  rules: readonly LinkRule[]
  declined: readonly string[]
  move: LearnedMove
}): SenderOffer | null {
  const { moves, rules, declined, move } = args
  const sender = move.sender
  if (!sender) {
    return null
  }
  const fromApp = moves.filter((item) => item.sender?.app === sender.app)
  if (sender.place) {
    const key = senderOfferKey(sender.app, sender.place, move.spaceId)
    const covered = rules.some(
      (rule) =>
        rule.enabled &&
        rule.match.kind === 'sender-title' &&
        rule.match.app === sender.app &&
        rule.match.value.toLowerCase() === sender.place?.toLowerCase()
    )
    const inARow = movesInARow(fromApp, (item) => item.sender?.place === sender.place, move.spaceId)
    return !covered && !declined.includes(key) && inARow >= MOVES_BEFORE_OFFER
      ? { app: sender.app, name: sender.name, place: sender.place, key }
      : null
  }
  const key = senderOfferKey(sender.app, null, move.spaceId)
  const covered = rules.some(
    (rule) => rule.enabled && rule.match.kind === 'sender-app' && rule.match.app === sender.app
  )
  const allHere = fromApp.every((item) => item.spaceId === move.spaceId)
  return !covered && !declined.includes(key) && allHere && fromApp.length >= APP_MOVES_BEFORE_OFFER
    ? { app: sender.app, name: sender.name, place: null, key }
    : null
}

/** Moves the rule at `from` to `to`, for the up and down buttons. */
export function reorderRules(rules: readonly LinkRule[], from: number, to: number): LinkRule[] {
  if (from === to || from < 0 || to < 0 || from >= rules.length || to >= rules.length) {
    return [...rules]
  }
  const next = [...rules]
  const [moved] = next.splice(from, 1)
  if (moved) {
    next.splice(to, 0, moved)
  }
  return next
}
