import { describe, expect, it } from 'vitest'
import type { LinkRule } from '../link-rules'
import { covers, groupRules, hiddenRules, triedOrder } from './links-page-model'

function rule(id: string, match: LinkRule['match'], extra: Partial<LinkRule> = {}): LinkRule {
  return {
    id,
    enabled: true,
    match,
    target: { kind: 'space', spaceId: 'acme' },
    source: 'manual',
    ...extra
  }
}

describe('groupRules', () => {
  it('puts rules under their space, outside Forca, or broken when the space is gone', () => {
    const acme = rule('a', { kind: 'site', value: 'linear.app/acme' })
    const window = rule(
      'w',
      { kind: 'site', value: 'meet.google.com' },
      {
        target: { kind: 'link-window' }
      }
    )
    const gone = rule(
      'g',
      { kind: 'site', value: 'x.com' },
      {
        target: { kind: 'space', spaceId: 'old' }
      }
    )
    const groups = groupRules([acme, window, gone], new Set(['acme']))
    expect(groups.bySpace.get('acme')).toEqual([acme])
    expect(groups.outside).toEqual([window])
    expect(groups.broken).toEqual([gone])
  })
})

describe('covers', () => {
  it('a site covers its paths and subdomains, not other sites', () => {
    const site = { kind: 'site', value: 'linear.app' } as const
    expect(covers(site, { kind: 'site', value: 'linear.app/acme' })).toBe(true)
    expect(covers(site, { kind: 'exact', value: 'https://eu.linear.app/x' })).toBe(true)
    expect(covers(site, { kind: 'site', value: 'github.com' })).toBe(false)
    expect(covers({ kind: 'site', value: 'linear.app/acme' }, site)).toBe(false)
  })

  it('contains covers addresses with its text; sender rules stay apart', () => {
    const contains = { kind: 'contains', value: 'acme' } as const
    expect(covers(contains, { kind: 'site', value: 'linear.app/acme' })).toBe(true)
    expect(covers(contains, { kind: 'sender-app', app: 'slack', name: 'Slack' })).toBe(false)
    const app = { kind: 'sender-app', app: 'slack', name: 'Slack' } as const
    expect(covers(app, { kind: 'sender-title', app: 'slack', name: 'Slack', value: 'pay' })).toBe(
      true
    )
    expect(covers(app, { kind: 'site', value: 'slack.com' })).toBe(false)
  })
})

describe('hiddenRules', () => {
  it('names the earlier rule that always wins', () => {
    const wide = rule('wide', { kind: 'site', value: 'linear.app' })
    const narrow = rule('narrow', { kind: 'site', value: 'linear.app/acme' })
    expect(hiddenRules([wide, narrow]).get('narrow')).toBe(wide)
    expect(hiddenRules([narrow, wide]).size).toBe(0)
  })

  it('tries learned rules last, and skips rules that are off', () => {
    const learned = rule('l', { kind: 'site', value: 'linear.app' }, { source: 'learned' })
    const own = rule('o', { kind: 'site', value: 'linear.app/acme' })
    expect(triedOrder([learned, own]).map((entry) => entry.id)).toEqual(['o', 'l'])
    expect(hiddenRules([learned, own]).size).toBe(0)
    const off = rule('off', { kind: 'site', value: 'linear.app' }, { enabled: false })
    expect(hiddenRules([off, own]).size).toBe(0)
  })
})
