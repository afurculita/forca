import { describe, expect, it } from 'vitest'
import { adblockHideRules, withAdblockHideRule, withoutAdblockFilterLine } from './adblock-filters'

describe('Block an element rules in My filters', () => {
  it('adds a site rule once, without www, after the user’s own rules', () => {
    const first = withAdblockHideRule('||ads.example^\n', 'www.news.example', '.promo')
    expect(first).toBe('||ads.example^\nnews.example##.promo')
    expect(withAdblockHideRule(first, 'news.example', '.promo')).toBe(first)
    expect(withAdblockHideRule('', 'a.example', '#x')).toBe('a.example###x')
  })

  it('lists only site hiding rules, not network rules, page scripts or exceptions', () => {
    const filters = [
      '||ads.example^',
      'news.example##.promo',
      'news.example##+js(set, x, 1)',
      'news.example#@#.keep',
      '##.everywhere',
      'news.example##.promo',
      'a.example,b.example##.both'
    ].join('\n')
    expect(adblockHideRules(filters)).toEqual([
      { line: 'news.example##.promo', site: 'news.example', selector: '.promo' }
    ])
  })

  it('removes one exact line', () => {
    expect(withoutAdblockFilterLine('a\nnews.example##.promo\nb', 'news.example##.promo')).toBe(
      'a\nb'
    )
  })
})
