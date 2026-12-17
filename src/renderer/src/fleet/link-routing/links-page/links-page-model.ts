import { ruleMatches, type LinkRule, type LinkRuleMatch } from '../link-rules'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 4): how the Links page lays out rules. Rules
 * show under the space they send to; the rest go under "Outside Forca", and rules whose space is
 * gone under "Needs you". Pure, so it is easy to test.
 */

export type RuleGroups = {
  bySpace: ReadonlyMap<string, readonly LinkRule[]>
  /** Rules that keep a link on screen, or send it to the link window or your other browser. */
  outside: readonly LinkRule[]
  /** Rules whose space no longer exists. */
  broken: readonly LinkRule[]
}

export function groupRules(rules: readonly LinkRule[], spaceIds: ReadonlySet<string>): RuleGroups {
  const bySpace = new Map<string, LinkRule[]>()
  const outside: LinkRule[] = []
  const broken: LinkRule[] = []
  for (const rule of rules) {
    if (rule.target.kind !== 'space') {
      outside.push(rule)
    } else if (!spaceIds.has(rule.target.spaceId)) {
      broken.push(rule)
    } else {
      bySpace.set(rule.target.spaceId, [...(bySpace.get(rule.target.spaceId) ?? []), rule])
    }
  }
  return { bySpace, outside, broken }
}

/** The order rules are tried in: your own rules (and Arc's) first, learned rules after sure clues. */
export function triedOrder(rules: readonly LinkRule[]): LinkRule[] {
  return [
    ...rules.filter((rule) => rule.source !== 'learned'),
    ...rules.filter((rule) => rule.source === 'learned')
  ]
}

function lower(value: string): string {
  return value.trim().toLowerCase()
}

/** True when every link `inner` matches, `outer` matches too (a fair guess for `contains`). */
export function covers(outer: LinkRuleMatch, inner: LinkRuleMatch): boolean {
  if (outer.kind === 'sender-app') {
    return (inner.kind === 'sender-app' || inner.kind === 'sender-title') && inner.app === outer.app
  }
  if (outer.kind === 'sender-title') {
    return (
      inner.kind === 'sender-title' &&
      inner.app === outer.app &&
      lower(inner.value).includes(lower(outer.value))
    )
  }
  if (inner.kind === 'sender-app' || inner.kind === 'sender-title' || !lower(outer.value)) {
    return false
  }
  if (outer.kind === 'contains') {
    return lower(inner.value).includes(lower(outer.value))
  }
  if (inner.kind === 'contains') {
    return false
  }
  // A site or an exact address: test it as a link (a site as its own start page).
  const href = /^[a-z]+:\/\//i.test(inner.value) ? inner.value : `https://${inner.value}`
  return ruleMatches(outer, href)
}

/** Each rule on that an earlier rule (in the order tried) always beats, with that earlier rule. */
export function hiddenRules(rules: readonly LinkRule[]): ReadonlyMap<string, LinkRule> {
  const hidden = new Map<string, LinkRule>()
  const tried = triedOrder(rules).filter((rule) => rule.enabled)
  tried.forEach((rule, index) => {
    const first = tried.slice(0, index).find((earlier) => covers(earlier.match, rule.match))
    if (first) {
      hidden.set(rule.id, first)
    }
  })
  return hidden
}
