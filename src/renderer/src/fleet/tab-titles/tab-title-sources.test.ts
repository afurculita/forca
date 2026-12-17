import { describe, expect, it } from 'vitest'
import { snapshotText, tabTitleSource, terminalCommandTitle } from './tab-title-sources'

const row = { tabId: 't1', label: 'Funding Queue | Admin', url: null, loading: false }

describe('tabTitleSource', () => {
  it('keys a page by its address and title', () => {
    const found = tabTitleSource(
      { id: 't1', entityId: 'b1', contentType: 'browser' },
      { ...row, url: 'https://admin.example.com/queue?page=2' },
      '/repo'
    )
    expect(found).toEqual({
      key: 'page|admin.example.com/queue?page=2|Funding Queue | Admin',
      source: {
        id: 't1',
        kind: 'page',
        title: 'Funding Queue | Admin',
        where: 'admin.example.com/queue'
      }
    })
  })

  it('tells videos on one path apart, and ignores an unread count', () => {
    const tab = { id: 't1', entityId: 'b1', contentType: 'browser' as const }
    const key = (url: string, label: string) => tabTitleSource(tab, { ...row, url, label }, '')?.key
    const a = 'https://www.youtube.com/watch?v=a#t=10'
    const b = 'https://www.youtube.com/watch?v=b'
    // The address changes before the title: video B must not get video A's saved name.
    expect(key(b, '(9) Video A - YouTube')).not.toBe(key(a, '(9) Video A - YouTube'))
    expect(key(a, '(9) Video A - YouTube')).toBe(key(a, '(16) Video A - YouTube'))
    expect(key(a, '(99+) Video A - YouTube')).toBe(
      'page|www.youtube.com/watch?v=a|Video A - YouTube'
    )
    expect(tabTitleSource(tab, { ...row, url: a, label: '(9) Video A' }, '')?.source.title).toBe(
      'Video A'
    )
    // A count in the middle of a title is part of it.
    expect(key(a, 'Top (10) songs')).toBe('page|www.youtube.com/watch?v=a|Top (10) songs')
  })

  it('skips pages still loading or blank', () => {
    const tab = { id: 't1', entityId: 'b1', contentType: 'browser' as const }
    expect(tabTitleSource(tab, { ...row, url: 'https://x.com', loading: true }, '')).toBeNull()
    expect(tabTitleSource(tab, { ...row, url: 'about:blank' }, '')).toBeNull()
  })

  it('sends a file path inside the workspace', () => {
    const found = tabTitleSource(
      {
        id: '/repo/apps/api/org.schema.ts',
        entityId: '/repo/apps/api/org.schema.ts',
        contentType: 'editor'
      },
      { ...row, label: 'org.schema.ts' },
      '/repo'
    )
    expect(found?.source.where).toBe('apps/api/org.schema.ts')
    expect(found?.key).toBe('file|editor|/repo/apps/api/org.schema.ts')
  })

  it('keeps one key per terminal and leaves chats and renamed tabs alone', () => {
    expect(
      tabTitleSource(
        { id: 't9', entityId: 't9', contentType: 'terminal' },
        { ...row, label: 'zsh' },
        ''
      )?.key
    ).toBe('terminal|t9|')
    expect(
      tabTitleSource(
        { id: 't9', entityId: 't9', contentType: 'terminal', viewMode: 'chat' },
        row,
        ''
      )
    ).toBeNull()
    expect(
      tabTitleSource(
        { id: 't9', entityId: 't9', contentType: 'terminal', customLabel: 'Mine' },
        row,
        ''
      )
    ).toBeNull()
  })
})

describe('other tab kinds', () => {
  it('names app views by their title', () => {
    const found = tabTitleSource(
      { id: 'pr', entityId: 'pr-812', contentType: 'pull-request' },
      { ...row, label: 'Deploy to production #812' },
      ''
    )
    expect(found).toEqual({
      key: 'view|pull-request|Deploy to production #812',
      source: { id: 'pr', kind: 'view', title: 'Deploy to production #812' }
    })
  })

  it('leaves chats and rooms alone', () => {
    expect(
      tabTitleSource({ id: 'c', entityId: 'c', contentType: 'agent-session' }, row, '')
    ).toBeNull()
    expect(tabTitleSource({ id: 'r', entityId: 'r', contentType: 'room' }, row, '')).toBeNull()
  })

  it('keys a terminal by the command it runs, not its idle shell name', () => {
    expect(terminalCommandTitle('make')).toBe('make')
    expect(terminalCommandTitle('Terminal 4')).toBe('')
    expect(terminalCommandTitle('-zsh')).toBe('')
    const key = (label: string) =>
      tabTitleSource({ id: 't', entityId: 't', contentType: 'terminal' }, { ...row, label }, '')
        ?.key
    expect(key('make')).toBe('terminal|t|make')
    expect(key('zsh')).toBe('terminal|t|')
  })
})

describe('snapshotText', () => {
  it('drops escapes and keeps the last drawing of a line', () => {
    expect(snapshotText('\u001b[32mok\u001b[0m\r\nbuild 10%\rbuild 100%\r\n')).toBe(
      'ok\nbuild 100%\n'
    )
  })
})
