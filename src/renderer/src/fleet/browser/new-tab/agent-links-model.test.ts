import { describe, expect, it } from 'vitest'
import {
  addAgentLink,
  agentForTerminal,
  latestAgentInWorkspace,
  MAX_AGENT_LINKS_PER_WORKSPACE,
  parseAgentLinks,
  type FleetAgentLink
} from './agent-links-model'
import { isAgentLinkCandidate } from '../../../../../shared/fleet/browser-agent-links'

const link = (url: string, at: number): FleetAgentLink => ({
  url,
  at,
  agent: 'Claude Code',
  source: 'printed'
})

describe('agent links', () => {
  it('keeps the newest first and moves a repeated URL to the top', () => {
    let links = addAgentLink([], link('https://a.dev', 1))
    links = addAgentLink(links, link('https://b.dev', 2))
    links = addAgentLink(links, link('https://a.dev/', 3))
    expect(links.map((l) => [l.url, l.at])).toEqual([
      ['https://a.dev/', 3],
      ['https://b.dev', 2]
    ])
  })

  it('keeps at most the cap', () => {
    let links: FleetAgentLink[] = []
    for (let i = 0; i < MAX_AGENT_LINKS_PER_WORKSPACE + 5; i++) {
      links = addAgentLink(links, link(`https://x.dev/${i}`, i))
    }
    expect(links).toHaveLength(MAX_AGENT_LINKS_PER_WORKSPACE)
    expect(links[0]?.at).toBe(MAX_AGENT_LINKS_PER_WORKSPACE + 4)
  })

  const statuses = [
    { paneKey: 'tab-1:leaf', tabId: 'tab-1', worktreeId: 'w1', agentType: 'claude', updatedAt: 5 },
    { paneKey: 'tab-2:leaf', worktreeId: 'w1', agentType: 'codex', updatedAt: 9 }
  ]

  it('names the agent running in the terminal that printed the URL', () => {
    const ptyIdsByTabId = { 'tab-1': ['pty-a'], 'tab-2': ['pty-b'], 'tab-3': ['pty-c'] }
    expect(agentForTerminal({ ptyId: 'pty-a', ptyIdsByTabId, statuses })).toBe('Claude')
    expect(agentForTerminal({ ptyId: 'pty-b', ptyIdsByTabId, statuses })).toBe('Codex')
    // A plain shell has no agent, so its URLs are not recorded.
    expect(agentForTerminal({ ptyId: 'pty-c', ptyIdsByTabId, statuses })).toBeNull()
    expect(agentForTerminal({ ptyId: 'pty-x', ptyIdsByTabId, statuses })).toBeNull()
  })

  it('names the most recent agent of a workspace', () => {
    expect(latestAgentInWorkspace('w1', statuses)).toBe('Codex')
    expect(latestAgentInWorkspace('w2', statuses)).toBeNull()
  })

  it('leaves bare local dev-server addresses out', () => {
    expect(isAgentLinkCandidate('http://localhost:5173/')).toBe(false)
    expect(isAgentLinkCandidate('http://127.0.0.1:3000')).toBe(false)
    expect(isAgentLinkCandidate('http://localhost:5173/settings')).toBe(true)
    expect(isAgentLinkCandidate('https://app.vercel.app')).toBe(true)
    expect(isAgentLinkCandidate('file:///tmp/x')).toBe(false)
  })

  it('drops broken saved data', () => {
    expect(parseAgentLinks(null)).toEqual({})
    expect(
      parseAgentLinks({
        w1: [{ url: 'https://a.dev', at: 1, source: 'opened' }, { url: 2 }],
        w2: 'x'
      })
    ).toEqual({ w1: [{ url: 'https://a.dev', at: 1, agent: null, source: 'opened' }] })
  })
})
