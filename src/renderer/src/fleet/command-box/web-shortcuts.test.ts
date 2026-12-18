import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WEB_SHORTCUTS,
  shortcutsForSpace,
  toWebShortcuts,
  webShortcutProblem,
  webShortcutUrl,
  type WebShortcut
} from './web-shortcuts'

const custom = (over: Partial<WebShortcut>): WebShortcut => ({
  id: 'c1',
  keyword: 'fi',
  name: 'Forca issues',
  url: 'https://github.com/x/forca/issues?q=%s',
  opensIn: 'page',
  builtIn: false,
  hidden: false,
  spaceId: null,
  ...over
})

describe('webShortcutUrl', () => {
  it('puts the encoded words in the slot', () => {
    expect(webShortcutUrl(DEFAULT_WEB_SHORTCUTS[0], ' a&b #c ')).toBe(
      'https://www.google.com/search?q=a%26b%20%23c'
    )
  })
})

describe('shortcutsForSpace', () => {
  it('leaves out hidden ones and other spaces’ ones', () => {
    const all = [
      ...DEFAULT_WEB_SHORTCUTS.map((s) => (s.id === 'npm' ? { ...s, hidden: true } : s)),
      custom({ spaceId: 'space-b' })
    ]
    const keywords = shortcutsForSpace(all, 'space-a').map((s) => s.keyword)
    expect(keywords).not.toContain('npm')
    expect(keywords).not.toContain('fi')
    expect(keywords).toContain('g')
  })

  it('lets a space’s own shortcut win over an every-space one with the same keyword', () => {
    const all = [...DEFAULT_WEB_SHORTCUTS, custom({ keyword: 'gh', spaceId: 'forca' })]
    expect(shortcutsForSpace(all, 'forca').find((s) => s.keyword === 'gh')?.id).toBe('c1')
    expect(shortcutsForSpace(all, 'other').find((s) => s.keyword === 'gh')?.id).toBe('github')
  })
})

describe('webShortcutProblem', () => {
  const all = [...DEFAULT_WEB_SHORTCUTS]
  it('accepts a good shortcut', () => {
    expect(webShortcutProblem(custom({}), all)).toBeNull()
  })
  it('names what is wrong', () => {
    expect(webShortcutProblem(custom({ keyword: ' ' }), all)).toBe('keyword-empty')
    expect(webShortcutProblem(custom({ keyword: 'g h' }), all)).toBe('keyword-space')
    expect(webShortcutProblem(custom({ keyword: '#x' }), all)).toBe('keyword-sigil')
    expect(webShortcutProblem(custom({ keyword: 'GH' }), all)).toBe('keyword-taken')
    expect(webShortcutProblem(custom({ name: '' }), all)).toBe('name-empty')
    expect(webShortcutProblem(custom({ url: 'javascript:%s' }), all)).toBe('url-invalid')
    expect(webShortcutProblem(custom({ url: 'https://x.com/search' }), all)).toBe('url-no-slot')
  })
  it('allows the same keyword in a space, and editing a shortcut without clashing with itself', () => {
    expect(webShortcutProblem(custom({ keyword: 'gh', spaceId: 'forca' }), all)).toBeNull()
    expect(webShortcutProblem({ ...DEFAULT_WEB_SHORTCUTS[1], name: 'Hub' }, all)).toBeNull()
  })
})

describe('toWebShortcuts', () => {
  it('gives the defaults when nothing is saved', () => {
    expect(toWebShortcuts(null).map((s) => s.id)).toEqual(DEFAULT_WEB_SHORTCUTS.map((s) => s.id))
  })
  it('keeps saved order and edits, drops broken entries, and adds new built-ins', () => {
    const list = toWebShortcuts([
      custom({}),
      { ...DEFAULT_WEB_SHORTCUTS[1], keyword: 'GIT', hidden: true },
      { id: 'broken' },
      custom({})
    ])
    expect(list[0]).toMatchObject({ id: 'c1', builtIn: false })
    expect(list[1]).toMatchObject({ id: 'github', keyword: 'git', hidden: true, builtIn: true })
    expect(list.filter((s) => s.id === 'c1')).toHaveLength(1)
    expect(list.map((s) => s.id)).toContain('google')
    expect(list).toHaveLength(DEFAULT_WEB_SHORTCUTS.length + 1)
  })
})
