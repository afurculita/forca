import { describe, expect, it } from 'vitest'
import { normalizeBrowserTitle } from '@/store/slices/browser/pages/browser-page-records'
import {
  forcaTabPageId,
  forcaTabPageOf,
  forcaTabPageTitle,
  keepsForcaPageAddress,
  newTabAddress
} from './forca-page-tab'
import { isBlankBrowserUrl } from '../../../../../shared/browser/browser-blank-page'
import { normalizeBrowserNavigationUrl } from '../../../../../shared/browser/navigation/browser-url'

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

  it('shows nothing for web pages and places that are not tab pages', () => {
    expect(forcaTabPageOf('https://example.com')).toBeNull()
    expect(forcaTabPageOf('about:blank')).toBeNull()
    expect(forcaTabPageOf('forca://activity')).toBeNull()
    expect(forcaTabPageOf('forca://mobile')).toBeNull()
    expect(forcaTabPageOf('forca://newtab')).toBeNull()
    expect(forcaTabPageOf('forca://nowhere-at-all')).toBeNull()
  })

  it('reads the other pages and where inside them (FOR-430)', () => {
    expect(forcaTabPageOf('forca://tasks')).toEqual({ kind: 'tasks', key: null })
    expect(forcaTabPageOf('forca://tasks/FOR-12')).toEqual({ kind: 'tasks', key: 'FOR-12' })
    expect(forcaTabPageOf('forca://memory/github.com-org-repo/knowledge')).toEqual({
      kind: 'memory',
      project: 'github.com-org-repo',
      tab: 'knowledge'
    })
    expect(forcaTabPageOf('forca://focus')).toEqual({ kind: 'focus', tab: 'now' })
    expect(forcaTabPageOf('forca://focus/rules')).toEqual({ kind: 'focus', tab: 'rules' })
    expect(forcaTabPageOf('forca://links')).toEqual({ kind: 'page', page: 'links' })
    expect(forcaTabPageOf('forca://plugins')).toEqual({ kind: 'page', page: 'plugins' })
  })

  it('names one tab per page, wherever inside it', () => {
    const id = (url: string): string | null => {
      const page = forcaTabPageOf(url)
      return page ? forcaTabPageId(page) : null
    }
    expect(id('forca://tasks')).toBe(id('forca://tasks/FOR-12'))
    expect(id('forca://focus/time')).toBe(id('forca://focus'))
    expect(id('forca://links')).not.toBe(id('forca://skills'))
    expect(id('forca://settings/appearance')).toBe('settings')
  })

  it('keeps the page title, whatever the blank webview reports', () => {
    expect(forcaTabPageTitle('forca://settings/appearance')).toBe('Settings')
    expect(forcaTabPageTitle('forca://tasks/FOR-12')).toBe('Tasks')
    expect(forcaTabPageTitle('forca://automations')).toBe('Automations')
    expect(normalizeBrowserTitle('New Tab', 'forca://focus/rules')).toBe('Focus')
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

describe('the new tab page (FOR-431)', () => {
  it('stores forca://newtab for every form of the blank page', () => {
    expect(newTabAddress('about:blank')).toBe('forca://newtab')
    expect(newTabAddress('data:text/html,')).toBe('forca://newtab')
    expect(newTabAddress('forca://newtab')).toBe('forca://newtab')
    expect(newTabAddress('https://example.com/')).toBe('https://example.com/')
  })

  it('is a blank tab that loads the blank page', () => {
    expect(isBlankBrowserUrl('forca://newtab')).toBe(true)
    expect(normalizeBrowserNavigationUrl('forca://newtab')).toBe('data:text/html,')
    expect(forcaTabPageOf('forca://newtab')).toBeNull()
    expect(normalizeBrowserTitle('', 'forca://newtab')).toBe('New Tab')
  })

  it('keeps a page tab when its webview reports blank, and lets a new tab become a page', () => {
    expect(keepsForcaPageAddress('forca://tasks', newTabAddress('data:text/html,'))).toBe(true)
    expect(keepsForcaPageAddress('forca://newtab', 'https://example.com/')).toBe(false)
  })
})
