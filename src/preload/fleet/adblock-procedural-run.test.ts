// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { parseAdblockProceduralRules } from '../../shared/fleet/adblock/adblock-procedural'
import {
  ADBLOCK_HIDE_ATTR,
  ADBLOCK_STYLE_ATTR,
  adblockProceduralMatches,
  createAdblockProceduralRunner
} from './adblock-procedural-run'

type Step = { type: string; arg: string }

function rule(steps: Step[], action?: { type: string; arg?: string }) {
  const [parsed] = parseAdblockProceduralRules([JSON.stringify({ selector: steps, action })])
  if (!parsed) {
    throw new Error('rule did not read')
  }
  return parsed
}

const css = (arg: string): Step => ({ type: 'css-selector', arg })

beforeEach(() => {
  document.body.innerHTML = `
    <div class="feed">
      <div class="post" id="p1"><span class="tag">Sponsored</span> Buy now</div>
      <div class="post" id="p2"><span class="tag">News</span> The story</div>
      <div class="card" id="c1"><div><span class="label" id="l1">Ad</span></div></div>
      <div class="post" id="p3" data-slot="ad-12">A much longer text than the others</div>
    </div>`
})

const ids = (elements: Element[]): string[] => elements.map((element) => element.id)

describe('adblockProceduralMatches', () => {
  it('keeps the elements with the text', () => {
    expect(
      ids(
        adblockProceduralMatches(
          rule([css('.post'), { type: 'has-text', arg: 'Sponsored' }]),
          document
        )
      )
    ).toEqual(['p1'])
    expect(
      ids(
        adblockProceduralMatches(
          rule([css('.post'), { type: 'has-text', arg: '/story$/' }]),
          document
        )
      )
    ).toEqual(['p2'])
  })

  it('walks up by a count or to a selector', () => {
    expect(
      ids(adblockProceduralMatches(rule([css('#l1'), { type: 'upward', arg: '2' }]), document))
    ).toEqual(['c1'])
    expect(
      ids(adblockProceduralMatches(rule([css('#l1'), { type: 'upward', arg: '.card' }]), document))
    ).toEqual(['c1'])
  })

  it('follows a CSS step with a combinator, and filters with a plain one', () => {
    expect(
      ids(
        adblockProceduralMatches(
          rule([css('.post'), { type: 'has-text', arg: 'Sponsored' }, css('+ .post')]),
          document
        )
      )
    ).toEqual(['p2'])
    expect(
      ids(
        adblockProceduralMatches(
          rule([css('div'), { type: 'has-text', arg: 'Ad' }, css('.card')]),
          document
        )
      )
    ).toEqual(['c1'])
  })

  it('matches attributes, text length and the page path', () => {
    expect(
      ids(
        adblockProceduralMatches(
          rule([css('.post'), { type: 'matches-attr', arg: 'data-slot=/^ad-\\d+$/' }]),
          document
        )
      )
    ).toEqual(['p3'])
    expect(
      ids(
        adblockProceduralMatches(
          rule([css('.post'), { type: 'min-text-length', arg: '25' }]),
          document
        )
      )
    ).toEqual(['p3'])
    expect(
      adblockProceduralMatches(
        rule([css('.post'), { type: 'matches-path', arg: '/nowhere' }]),
        document
      )
    ).toEqual([])
  })

  it('starts from the whole page after a page path test', () => {
    const path = `${location.pathname}${location.search}`
    expect(
      ids(
        adblockProceduralMatches(
          rule([{ type: 'matches-path', arg: path }, css(' .feed > #p2')]),
          document
        )
      )
    ).toEqual(['p2'])
  })

  it('picks nothing for a selector the browser can’t read', () => {
    expect(adblockProceduralMatches(rule([css('div:::nope')]), document)).toEqual([])
  })
})

describe('createAdblockProceduralRunner', () => {
  it('hides, restyles, removes and strips, once each', () => {
    const added: string[] = []
    const run = createAdblockProceduralRunner(
      [
        rule([css('.post'), { type: 'has-text', arg: 'Sponsored' }]),
        rule([css('#p2')], { type: 'style', arg: 'opacity: 0' }),
        rule([css('#c1')], { type: 'remove' }),
        rule([css('#p3')], { type: 'remove-attr', arg: 'data-slot' }),
        rule([css('#p3')], { type: 'remove-class', arg: 'post' })
      ],
      document,
      (text) => added.push(text)
    )
    run()
    expect(document.getElementById('p1')?.hasAttribute(ADBLOCK_HIDE_ATTR)).toBe(true)
    expect(document.getElementById('p2')?.getAttribute(ADBLOCK_STYLE_ATTR)).toBe('1')
    expect(document.getElementById('c1')).toBeNull()
    expect(document.getElementById('p3')?.hasAttribute('data-slot')).toBe(false)
    expect(document.getElementById('p3')?.classList.contains('post')).toBe(false)
    run()
    expect(added).toEqual([
      `[${ADBLOCK_HIDE_ATTR}]{display:none!important}`,
      `[${ADBLOCK_STYLE_ATTR}~="1"]{opacity: 0}`
    ])
  })
})
