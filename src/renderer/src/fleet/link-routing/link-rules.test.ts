import { describe, expect, it } from 'vitest'
import {
  firstMatchingRule,
  isNarrowSite,
  learnedSite,
  movesInARow,
  offerKey,
  reorderRules,
  ruleMatches,
  shouldOfferRule,
  type LinkRule
} from './link-rules'

function rule(id: string, match: LinkRule['match'], enabled = true): LinkRule {
  return { id, enabled, match, target: { kind: 'space', spaceId: id }, source: 'manual' }
}

describe('ruleMatches', () => {
  it('matches a site and its subdomains', () => {
    const site = { kind: 'site', value: 'atlassian.net' } as const
    expect(ruleMatches(site, 'https://acme.atlassian.net/browse/X-1')).toBe(true)
    expect(ruleMatches(site, 'https://atlassian.net')).toBe(true)
    expect(ruleMatches(site, 'https://notatlassian.net')).toBe(false)
  })

  it('matches a site with a path start, at a path boundary', () => {
    const site = { kind: 'site', value: 'linear.app/acme' } as const
    expect(ruleMatches(site, 'https://linear.app/acme/issue/A-1')).toBe(true)
    expect(ruleMatches(site, 'https://linear.app/Acme')).toBe(true)
    expect(ruleMatches(site, 'https://linear.app/acme-two/issue/B-1')).toBe(false)
    expect(ruleMatches(site, 'https://linear.app/other')).toBe(false)
  })

  it('reads a site typed with a scheme or www', () => {
    expect(
      ruleMatches({ kind: 'site', value: 'https://www.figma.com/' }, 'https://figma.com/file/x')
    ).toBe(true)
  })

  it('matches contains anywhere, ignoring case', () => {
    expect(ruleMatches({ kind: 'contains', value: 'Asana' }, 'https://app.asana.com/0/1')).toBe(
      true
    )
    expect(ruleMatches({ kind: 'contains', value: 'asana' }, 'https://example.com')).toBe(false)
  })

  it('matches exact addresses, ignoring #part and trailing slash', () => {
    const exact = { kind: 'exact', value: 'https://a.com/x/' } as const
    expect(ruleMatches(exact, 'https://a.com/x#top')).toBe(true)
    expect(ruleMatches(exact, 'https://a.com/x/y')).toBe(false)
  })

  it('never matches empty values or non-web links', () => {
    expect(ruleMatches({ kind: 'contains', value: ' ' }, 'https://a.com')).toBe(false)
    expect(ruleMatches({ kind: 'contains', value: 'a' }, 'mailto:a@b.c')).toBe(false)
  })
})

describe('firstMatchingRule', () => {
  it('takes the first rule that is on and matches', () => {
    const rules = [
      rule('off', { kind: 'contains', value: 'acme' }, false),
      rule('first', { kind: 'contains', value: 'acme' }),
      rule('second', { kind: 'site', value: 'acme.com' })
    ]
    expect(firstMatchingRule(rules, 'https://acme.com')?.id).toBe('first')
    expect(firstMatchingRule(rules, 'https://other.com')).toBeNull()
  })
})

describe('learnedSite', () => {
  it('keeps the team for sites that put it in the path', () => {
    expect(learnedSite('https://linear.app/Acme/issue/A-1')).toBe('linear.app/acme')
    expect(learnedSite('https://www.github.com/acme/api/pull/1')).toBe('github.com/acme')
  })

  it('uses the host for other sites', () => {
    expect(learnedSite('https://acme.atlassian.net/browse/X-1')).toBe('acme.atlassian.net')
    expect(learnedSite('https://linear.app')).toBe('linear.app')
    expect(learnedSite('mailto:a@b.c')).toBeNull()
  })
})

describe('shouldOfferRule', () => {
  const move = { site: 'linear.app/acme', spaceId: 'acme', at: 1 }

  it('offers after the same move twice', () => {
    const args = { rules: [], declined: [], site: move.site, spaceId: 'acme' }
    expect(shouldOfferRule({ ...args, moves: [move] })).toBe(false)
    expect(shouldOfferRule({ ...args, moves: [move, { ...move, at: 2 }] })).toBe(true)
  })

  it('does not count moves to another space', () => {
    expect(
      shouldOfferRule({
        moves: [move, { ...move, spaceId: 'home' }],
        rules: [],
        declined: [],
        site: move.site,
        spaceId: 'acme'
      })
    ).toBe(false)
  })

  it('does not offer after No, or when a rule covers the site', () => {
    const moves = [move, move]
    expect(
      shouldOfferRule({
        moves,
        rules: [],
        declined: [offerKey(move.site, 'acme')],
        site: move.site,
        spaceId: 'acme'
      })
    ).toBe(false)
    expect(
      shouldOfferRule({
        moves,
        rules: [rule('r', { kind: 'site', value: move.site })],
        declined: [],
        site: move.site,
        spaceId: 'acme'
      })
    ).toBe(false)
  })
  it('offers again when the rule for the site was turned off', () => {
    expect(
      shouldOfferRule({
        moves: [move, move],
        rules: [rule('r', { kind: 'site', value: move.site }, false)],
        declined: [],
        site: move.site,
        spaceId: 'acme'
      })
    ).toBe(true)
  })
})

describe('movesInARow', () => {
  const at = (spaceId: string, site = 'linear.app/acme') => ({ site, spaceId, at: 1 })
  const sameSite = (move: { site: string }) => move.site === 'linear.app/acme'

  it('counts the newest moves to the space', () => {
    expect(movesInARow([at('acme'), at('acme')], sameSite, 'acme')).toBe(2)
  })

  it('stops at a newer move elsewhere, so a correction is never outvoted', () => {
    expect(movesInARow([at('acme'), at('acme'), at('home')], sameSite, 'acme')).toBe(0)
    expect(movesInARow([at('home'), at('acme')], sameSite, 'acme')).toBe(1)
  })

  it('skips moves of another kind', () => {
    expect(
      movesInARow([at('acme'), at('home', 'github.com/x'), at('acme')], sameSite, 'acme')
    ).toBe(2)
  })
})

describe('isNarrowSite', () => {
  it('learns a team path by itself, but not a bare host', () => {
    expect(isNarrowSite('linear.app/acme')).toBe(true)
    expect(isNarrowSite('docs.google.com')).toBe(false)
  })
})

describe('reorderRules', () => {
  const rules = [
    rule('a', { kind: 'contains', value: 'a' }),
    rule('b', { kind: 'contains', value: 'b' })
  ]

  it('moves a rule and ignores moves out of range', () => {
    expect(reorderRules(rules, 1, 0).map((entry) => entry.id)).toEqual(['b', 'a'])
    expect(reorderRules(rules, 0, 5).map((entry) => entry.id)).toEqual(['a', 'b'])
  })
})
