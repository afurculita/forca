import { describe, expect, it } from 'vitest'
import {
  adblockPairMatcher,
  adblockTextMatcher,
  isSafeAdblockStyle,
  parseAdblockProceduralRules
} from './adblock-procedural'

// The texts are what Brave's engine gives for these rules (seen with adblock-rs 0.13.7).
const HAS_TEXT =
  '{"selector":[{"type":"css-selector","arg":"div.post"},{"type":"has-text","arg":"Sponsored"}]}'
const REMOVE =
  '{"selector":[{"type":"css-selector","arg":".ad-wrapper"}],"action":{"type":"remove"}}'
const STYLE =
  '{"selector":[{"type":"css-selector","arg":".banner"}],"action":{"type":"style","arg":"opacity: 0 !important"}}'

describe('parseAdblockProceduralRules', () => {
  it('reads the engine’s rules, hiding when no action is given', () => {
    expect(parseAdblockProceduralRules([HAS_TEXT, REMOVE, STYLE])).toEqual([
      {
        steps: [
          { type: 'css-selector', arg: 'div.post' },
          { type: 'has-text', arg: 'Sponsored' }
        ],
        action: { type: 'hide' }
      },
      { steps: [{ type: 'css-selector', arg: '.ad-wrapper' }], action: { type: 'remove' } },
      {
        steps: [{ type: 'css-selector', arg: '.banner' }],
        action: { type: 'style', arg: 'opacity: 0 !important' }
      }
    ])
  })

  it('drops broken rules, unknown steps and styles that could load or break out', () => {
    expect(
      parseAdblockProceduralRules([
        'not json',
        '{"selector":[]}',
        '{"selector":[{"type":"css-selector","arg":"a"},{"type":"watch-attr","arg":"x"}]}',
        '{"selector":[{"type":"css-selector","arg":"a"}],"action":{"type":"style","arg":"background: url(https://x)"}}',
        '{"selector":[{"type":"css-selector","arg":"a"}],"action":{"type":"style","arg":"color: red} body {display: none"}}',
        '{"selector":[{"type":"css-selector","arg":"a"}],"action":{"type":"run","arg":"x"}}'
      ])
    ).toEqual([])
  })
})

describe('matchers', () => {
  it('finds plain text anywhere, or by a regex', () => {
    expect(adblockTextMatcher('Sponsored')?.('A Sponsored post')).toBe(true)
    expect(adblockTextMatcher('/^promo\\d+$/i')?.('PROMO42')).toBe(true)
    expect(adblockTextMatcher('/^promo\\d+$/i')?.('a promo42')).toBe(false)
    expect(adblockTextMatcher('/(/')).toBeNull()
  })

  it('splits name and value, and a missing value matches any', () => {
    const attr = adblockPairMatcher('data-test="ad"', '=')
    expect(attr?.name('data-test') && attr.value('ad')).toBe(true)
    expect(attr?.value('ads')).toBe(false)
    const css = adblockPairMatcher('position: /fixed|sticky/', ':')
    expect(css?.name('position') && css.value('sticky')).toBe(true)
    expect(adblockPairMatcher('/^data-ad/', '=')?.value('anything')).toBe(true)
  })

  it('allows plain restyling only', () => {
    expect(isSafeAdblockStyle('opacity: 0 !important; height: 0')).toBe(true)
    expect(isSafeAdblockStyle('background-image: url(x)')).toBe(false)
    expect(isSafeAdblockStyle('color: red; } a { color: blue')).toBe(false)
  })
})
