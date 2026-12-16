import { addressKey } from './same-address'

/**
 * Forca fork (fleet/plans/link-routing.md, step 2): rules you write, import from Arc, or accept
 * when Forca offers one. Pure, so matching and the offer are easy to test.
 */

export type LinkRuleMatch =
  /** The site and its subdomains, optionally with a path start: `linear.app/acme`. */
  | { kind: 'site'; value: string }
  /** Any part of the address, ignoring case (Arc's "contains"). */
  | { kind: 'contains'; value: string }
  /** The whole address, ignoring a `#part` and a trailing slash (Arc's "is equal to"). */
  | { kind: 'exact'; value: string }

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

export function ruleMatches(match: LinkRuleMatch, href: string): boolean {
  const url = parse(href)
  const value = match.value.trim()
  if (!url || !value) {
    return false
  }
  switch (match.kind) {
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
export function firstMatchingRule(rules: readonly LinkRule[], href: string): LinkRule | null {
  return rules.find((rule) => rule.enabled && ruleMatches(rule.match, href)) ?? null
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
  const team = url.pathname.split('/').filter(Boolean)[0]
  return TEAM_IN_PATH.has(host) && team ? `${host}/${team.toLowerCase()}` : host
}

export type LearnedMove = { site: string; spaceId: string; at: number }

// Moves kept to learn from; older ones drop off.
export const MAX_MOVES = 200
// The same move this many times makes Forca offer a rule.
export const MOVES_BEFORE_OFFER = 2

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
  if (rules.some((rule) => rule.match.kind === 'site' && rule.match.value === site)) {
    return false
  }
  const same = moves.filter((move) => move.site === site && move.spaceId === spaceId)
  return same.length >= MOVES_BEFORE_OFFER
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
