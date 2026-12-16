import { describe, expect, it } from 'vitest'
import { addressKey, findOpenTab, findPrintedLink, type OpenTab } from './same-address'

describe('addressKey', () => {
  it('drops the #part and a trailing slash, and lowers the host', () => {
    expect(addressKey('https://Example.com/a/b/#top')).toBe('https://example.com/a/b')
    expect(addressKey('https://example.com/')).toBe('https://example.com')
    expect(addressKey('https://example.com/?q=1')).toBe('https://example.com?q=1')
  })

  it('keeps the query, since it often names a different page', () => {
    expect(addressKey('https://example.com/p?id=1')).not.toBe(
      addressKey('https://example.com/p?id=2')
    )
  })

  it('returns null for non-web links', () => {
    expect(addressKey('mailto:a@b.c')).toBeNull()
    expect(addressKey('nonsense')).toBeNull()
  })
})

describe('findOpenTab', () => {
  const tabs: OpenTab[] = [
    { worktreeId: 'a', tabId: 'a1', url: 'https://linear.app/acme/issue/X-1', createdAt: 1 },
    { worktreeId: 'b', tabId: 'b1', url: 'https://linear.app/acme/issue/X-1#c', createdAt: 5 },
    { worktreeId: 'c', tabId: 'c1', url: 'https://linear.app/acme/issue/X-1/', createdAt: 3 }
  ]

  it('prefers the workspace on screen', () => {
    expect(findOpenTab('https://linear.app/acme/issue/X-1', tabs, 'c')?.tabId).toBe('c1')
  })

  it('else takes the newest tab', () => {
    expect(findOpenTab('https://linear.app/acme/issue/X-1', tabs, 'z')?.tabId).toBe('b1')
  })

  it('returns null when nothing matches', () => {
    expect(findOpenTab('https://linear.app/acme/issue/X-2', tabs, 'a')).toBeNull()
  })
})

describe('findPrintedLink', () => {
  const links = [
    { worktreeId: 'old', url: 'http://localhost:5173/', at: 1 },
    { worktreeId: 'new', url: 'http://localhost:5173', at: 9 },
    { worktreeId: 'docs', url: 'https://preview.example.com/pr-4', at: 5 }
  ]

  it('matches a local page by its server, newest first', () => {
    expect(findPrintedLink('http://localhost:5173/settings', links, true)?.worktreeId).toBe('new')
  })

  it('matches other pages only by their exact address', () => {
    expect(findPrintedLink('https://preview.example.com/pr-4', links, false)?.worktreeId).toBe(
      'docs'
    )
    expect(findPrintedLink('https://preview.example.com/other', links, false)).toBeNull()
  })

  it('does not match a different port', () => {
    expect(findPrintedLink('http://localhost:3000/', links, true)).toBeNull()
  })
})
