import { describe, expect, it } from 'vitest'
import { speculationRulesFor, speculationRulesScript } from './speculation-rules'

type Rule = {
  source: string
  eagerness: string
  where: { and: Record<string, unknown>[] }
}

function rule(url: string): Rule {
  const json = speculationRulesFor(url)
  expect(json).not.toBeNull()
  return (JSON.parse(json!) as { prefetch: Rule[] }).prefetch[0]
}

describe('speculationRulesFor', () => {
  it('fetches same-site links on press on any web page', () => {
    const r = rule('https://news.ycombinator.com/item?id=1')
    expect(r.source).toBe('document')
    expect(r.eagerness).toBe('conservative')
    expect(r.where.and[0]).toEqual({ href_matches: '/*\\?*#*' })
  })

  it('fetches on hover where whole pages load on click (Wikipedia)', () => {
    expect(rule('https://de.wikipedia.org/wiki/Browser').eagerness).toBe('moderate')
    expect(rule('https://github.com/electron/electron').eagerness).toBe('conservative')
  })

  it('never fetches sign-out, delete, vote or download links', () => {
    const r = rule('https://news.ycombinator.com/')
    const risky = (r.where.and[1] as { not: { href_matches: string[] } }).not.href_matches
    for (const path of ['/*logout*', '/*delete*', '/*vote*', '/*unsubscribe*']) {
      expect(risky).toContain(`${path}\\?*#*`)
    }
    expect(r.where.and[2]).toEqual({ not: { selector_matches: '[download]' } })
  })

  it('has no rules for pages off the web', () => {
    expect(speculationRulesFor('about:blank')).toBeNull()
    expect(speculationRulesFor('file:///tmp/a.html')).toBeNull()
    expect(speculationRulesFor('not a url')).toBeNull()
  })
})

describe('speculationRulesScript', () => {
  it('adds the rules once, as a speculationrules script', () => {
    const rules = speculationRulesFor('https://example.com/')!
    const code = speculationRulesScript(rules)
    expect(code).toContain("s.type = 'speculationrules'")
    expect(code).toContain('forca-speculation-rules')
    expect(code).toContain(JSON.stringify(rules))
  })
})
