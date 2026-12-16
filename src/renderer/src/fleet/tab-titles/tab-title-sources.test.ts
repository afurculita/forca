import { describe, expect, it } from 'vitest'
import { tabTitleSource } from './tab-title-sources'

const row = { tabId: 't1', label: 'Funding Queue | Admin', url: null, loading: false }

describe('tabTitleSource', () => {
  it('keys a page by its address and title', () => {
    const found = tabTitleSource(
      { id: 't1', entityId: 'b1', contentType: 'browser' },
      { ...row, url: 'https://admin.example.com/queue?page=2' },
      '/repo'
    )
    expect(found).toEqual({
      key: 'page|admin.example.com/queue|Funding Queue | Admin',
      source: {
        id: 't1',
        kind: 'page',
        title: 'Funding Queue | Admin',
        where: 'admin.example.com/queue'
      }
    })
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
    expect(found?.key).toBe('file|/repo/apps/api/org.schema.ts')
  })

  it('keeps one key per terminal and leaves chats and renamed tabs alone', () => {
    expect(
      tabTitleSource({ id: 't9', entityId: 't9', contentType: 'terminal' }, row, '')?.key
    ).toBe('terminal|t9')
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
