import { describe, expect, it } from 'vitest'
import {
  agentNetworkAgentSites,
  agentNetworkKindFromLaunch,
  decideAgentNetworkHost,
  normalizeSitePattern,
  siteMatchesHost,
  webFetchRuleSites
} from './agent-network-sites'
import {
  agentNetworkBlockText,
  allowableHostOfBlockText,
  parseAgentNetworkBlock
} from './agent-network-blocks'

describe('website filter sites', () => {
  it('cleans what a person types and refuses a bare wildcard', () => {
    expect(normalizeSitePattern('https://Example.COM/docs?x=1')).toEqual({
      ok: true,
      site: 'example.com'
    })
    expect(normalizeSitePattern('*.example.com')).toEqual({
      ok: true,
      site: '*.example.com'
    })
    expect(normalizeSitePattern('**.example.com.')).toEqual({
      ok: true,
      site: '**.example.com'
    })
    expect(normalizeSitePattern('10.0.0.5')).toEqual({
      ok: true,
      site: '10.0.0.5'
    })
    for (const bad of ['*', '**', '*.com', 'ex*ample.com', 'a b.com', '', '999.1.1.1']) {
      expect(normalizeSitePattern(bad)).toEqual({ ok: false })
    }
  })

  it('matches the host, its subdomains, or both', () => {
    expect(siteMatchesHost('example.com', 'example.com')).toBe(true)
    expect(siteMatchesHost('example.com', 'www.example.com')).toBe(false)
    expect(siteMatchesHost('*.example.com', 'www.example.com')).toBe(true)
    expect(siteMatchesHost('*.example.com', 'example.com')).toBe(false)
    expect(siteMatchesHost('*.example.com', 'badexample.com')).toBe(false)
    expect(siteMatchesHost('**.example.com', 'example.com')).toBe(true)
    expect(siteMatchesHost('**.example.com', 'a.b.example.com')).toBe(true)
  })

  it('lets a deny win over an allow', () => {
    const lists = { allow: ['**.example.com'], deny: ['evil.example.com'] }
    expect(decideAgentNetworkHost(lists, 'API.Example.com.')).toBe('allow')
    expect(decideAgentNetworkHost(lists, 'evil.example.com')).toBe('denied-by-rule')
    expect(decideAgentNetworkHost(lists, 'example.org')).toBe('not-allowed')
  })

  it('reads WebFetch(domain:…) rules and skips the rest', () => {
    expect(
      webFetchRuleSites([
        'WebFetch(domain:docs.rs)',
        'WebFetch(domain:*.mdn.dev)',
        'WebFetch',
        'Bash(ls)'
      ])
    ).toEqual(['docs.rs', '*.mdn.dev'])
  })

  it('finds the agent a chat launch starts', () => {
    expect(agentNetworkKindFromLaunch('/opt/claude/2.1/claude', [])).toBe('claude')
    expect(
      agentNetworkKindFromLaunch('/usr/bin/node', [
        '/x/node_modules/@anthropic-ai/claude-code/cli.js'
      ])
    ).toBe('claude')
    expect(agentNetworkKindFromLaunch('/usr/local/bin/gemini', ['--experimental-acp'])).toBe(
      'gemini'
    )
    expect(agentNetworkKindFromLaunch('/bin/opencode', ['acp'])).toBe('opencode')
    expect(agentNetworkKindFromLaunch('/bin/mystery', [])).toBeNull()
    expect(agentNetworkAgentSites('claude')).toContain('**.anthropic.com')
    // An unknown agent gets the common model providers.
    expect(agentNetworkAgentSites(null)).toContain('api.openai.com')
  })

  it('turns a block event into a chat line, and only a plain block offers "Allow"', () => {
    const block = parseAgentNetworkBlock(
      JSON.stringify({
        sessionId: 's-1',
        host: 'example.com',
        reason: 'not-allowed',
        at: 1
      })
    )
    expect(block).not.toBeNull()
    const text = agentNetworkBlockText(block!)
    expect(text).toBe('Sandbox blocked a connection to `example.com`')
    expect(allowableHostOfBlockText(text)).toBe('example.com')
    expect(
      allowableHostOfBlockText(agentNetworkBlockText({ ...block!, reason: 'local-address' }))
    ).toBeNull()
    expect(
      parseAgentNetworkBlock('{"sessionId":"../x","host":"a","reason":"not-allowed","at":1}')
    ).toBeNull()
  })
})
