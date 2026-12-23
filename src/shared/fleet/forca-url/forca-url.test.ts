import { describe, expect, it } from 'vitest'
import { formatForcaUrl } from './forca-url-format'
import { isForcaSchemeUrl, parseForcaUrl } from './forca-url-parse'
import type { ForcaTarget } from './forca-url-types'

const ROUND_TRIPS: [string, ForcaTarget][] = [
  ['forca://settings', { kind: 'settings', page: null, section: null }],
  ['forca://settings/appearance', { kind: 'settings', page: 'appearance', section: null }],
  [
    'forca://settings/appearance#font-size',
    { kind: 'settings', page: 'appearance', section: 'font-size' }
  ],
  ['forca://tasks', { kind: 'tasks' }],
  ['forca://tasks/FOR-12', { kind: 'task', key: 'FOR-12' }],
  [
    'forca-task:///local/91cffcba-c9a5/422',
    { kind: 'task-ref', ref: { adapter: 'local', sourceId: '91cffcba-c9a5', id: '422' } }
  ],
  ['forca://memory', { kind: 'memory', project: null, tab: 'memory' }],
  ['forca://memory/forca', { kind: 'memory', project: 'forca', tab: 'memory' }],
  [
    'forca://memory/github.com-stablyai-orca/knowledge',
    { kind: 'memory', project: 'github.com-stablyai-orca', tab: 'knowledge' }
  ],
  ['forca://focus', { kind: 'focus', tab: null }],
  ['forca://focus/rules', { kind: 'focus', tab: 'rules' }],
  ['forca://links', { kind: 'page', page: 'links' }],
  ['forca://calls', { kind: 'page', page: 'calls' }],
  ['forca://call/3f2a9c1d0b4e', { kind: 'call', callId: '3f2a9c1d0b4e', atMs: null }],
  ['forca://call/3f2a9c1d0b4e#t-754', { kind: 'call', callId: '3f2a9c1d0b4e', atMs: 754_000 }],
  ['forca://automations', { kind: 'page', page: 'automations' }],
  [
    'forca://chat/4f6c2a10-1d2b-4c1e-9f00-2b7e1c9d0a11',
    { kind: 'chat', sessionId: '4f6c2a10-1d2b-4c1e-9f00-2b7e1c9d0a11', itemId: null }
  ],
  ['forca://chat/abc#item-42', { kind: 'chat', sessionId: 'abc', itemId: '42' }],
  ['forca://bot/helper', { kind: 'bot', link: { botId: 'helper' } }],
  [
    'forca://workspace/repo-1%3A%3A%2FUsers%2Fa%2Fapp',
    { kind: 'workspace', workspaceId: 'repo-1::/Users/a/app' }
  ],
  ['forca://project/github.com-org-app', { kind: 'project', project: 'github.com-org-app' }],
  [
    'forca://thread/repo-1%3A%3A%2FUsers%2Fa%2Fapp/claude/9b1c-77',
    {
      kind: 'thread',
      workspaceId: 'repo-1::/Users/a/app',
      agent: 'claude',
      agentSessionId: '9b1c-77'
    }
  ],
  ['forca://terminal/term-7', { kind: 'terminal', terminalId: 'term-7' }],
  ['forca://newtab', { kind: 'newtab' }],
  [
    'file:///Users/a/My%20App/src/App.tsx#L42C5',
    { kind: 'file', path: '/Users/a/My App/src/App.tsx', line: 42, column: 5 }
  ],
  ['file:///etc/hosts', { kind: 'file', path: '/etc/hosts', line: null, column: null }],
  ['https://example.com/a?b=1#c', { kind: 'web', url: 'https://example.com/a?b=1#c' }]
]

describe('forca URLs', () => {
  it.each(ROUND_TRIPS)('%s reads to its place and writes back the same', (url, target) => {
    expect(parseForcaUrl(url)).toEqual(target)
    expect(formatForcaUrl(target)).toBe(url)
  })

  it('reads old orca://bot links as forca://bot places', () => {
    const target = parseForcaUrl('orca://bot/helper?conversation=slack:T1-C2&botItem=3')
    expect(target).toEqual({
      kind: 'bot',
      link: { botId: 'helper', conversation: { source: 'slack', externalId: 'T1-C2' }, botItem: 3 }
    })
    expect(target && formatForcaUrl(target)).toBe(
      'forca://bot/helper?conversation=slack%3AT1-C2&botItem=3'
    )
  })

  it('tidies what people type: case, spaces, trailing slashes, task key case', () => {
    expect(parseForcaUrl('  FORCA://Settings/appearance/  ')).toEqual({
      kind: 'settings',
      page: 'appearance',
      section: null
    })
    expect(parseForcaUrl('forca://tasks/for-012')).toEqual({ kind: 'task', key: 'FOR-12' })
    expect(parseForcaUrl('file:///a.txt#L0')).toEqual({
      kind: 'file',
      path: '/a.txt',
      line: null,
      column: null
    })
  })

  it('drops a settings section without a page and a chat anchor that is not an item', () => {
    expect(parseForcaUrl('forca://settings#font-size')).toEqual({
      kind: 'settings',
      page: null,
      section: null
    })
    expect(parseForcaUrl('forca://chat/abc#top')).toEqual({
      kind: 'chat',
      sessionId: 'abc',
      itemId: null
    })
  })

  it.each([
    '',
    'javascript:alert(1)',
    'data:text/html,hi',
    'about:blank',
    'chrome://settings',
    'forca://',
    'forca://nowhere',
    'forca://links/extra',
    'forca://newtab/x',
    'forca://settings/Bad Page',
    'forca://settings/a/b',
    'forca://tasks/not-a-key',
    'forca://tasks/FOR-1/extra',
    'forca://memory/forca/inbox',
    'forca://focus/later',
    'forca://chat',
    'forca://chat/has%20space',
    'forca://workspace',
    'forca://project',
    'forca://project/a/b',
    'forca://thread/ws/claude',
    'forca://thread/ws/claude/id/extra',
    'forca://terminal/a/b',
    'forca://workspace/%E0%A4%A',
    'forca://bot/access-request?t=abc',
    'orca://skills/share/abc',
    'file://server/share/a.txt',
    'file:relative.txt',
    'forca-task:///nope/a/1',
    `forca://chat/${'a'.repeat(5000)}`,
    'forca://chat/a\nb'
  ])('names no place: %j', (url) => {
    expect(parseForcaUrl(url)).toBeNull()
  })

  it('tells forca:// links from the rest', () => {
    expect(isForcaSchemeUrl(' Forca://tasks')).toBe(true)
    expect(isForcaSchemeUrl('orca://bot/x')).toBe(false)
    expect(isForcaSchemeUrl('https://forca.dev')).toBe(false)
  })
})
