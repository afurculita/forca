import { describe, expect, it } from 'vitest'
import { normalizeBrowserTitle } from '@/store/slices/browser/pages/browser-page-records'
import { forcaTabPageOf, forcaTabPageTitle, keepsForcaPageAddress } from './forca-page-tab'

describe('forca page tabs', () => {
  it('reads the Settings page and section from the address', () => {
    expect(forcaTabPageOf('forca://settings')).toEqual({
      kind: 'settings',
      page: null,
      section: null
    })
    expect(forcaTabPageOf('forca://settings/appearance')).toMatchObject({
      kind: 'settings',
      page: 'appearance'
    })
  })

  it('shows nothing for web pages and places that are not pages yet', () => {
    expect(forcaTabPageOf('https://example.com')).toBeNull()
    expect(forcaTabPageOf('about:blank')).toBeNull()
    expect(forcaTabPageOf('forca://tasks')).toBeNull()
    expect(forcaTabPageOf('forca://nowhere-at-all')).toBeNull()
  })

  it('keeps the page title, whatever the blank webview reports', () => {
    expect(forcaTabPageTitle('forca://settings/appearance')).toBe('Settings')
    expect(normalizeBrowserTitle('New Tab', 'forca://settings')).toBe('Settings')
    expect(normalizeBrowserTitle('Example', 'https://example.com')).toBe('Example')
  })
})

describe('keepsForcaPageAddress', () => {
  it('keeps a Forca page address when the blank webview reports blank', () => {
    expect(keepsForcaPageAddress('forca://settings', 'about:blank')).toBe(true)
    expect(keepsForcaPageAddress('forca://settings', 'data:text/html,')).toBe(true)
  })

  it('lets real navigation through', () => {
    expect(keepsForcaPageAddress('forca://settings', 'https://example.com/')).toBe(false)
    expect(keepsForcaPageAddress('https://example.com/', 'about:blank')).toBe(false)
    expect(keepsForcaPageAddress(null, 'about:blank')).toBe(false)
  })
})
