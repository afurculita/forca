import { beforeEach, describe, expect, it, vi } from 'vitest'

const navigateForcaUrl = vi.fn(async (_url: string) => ({ kind: 'opened' }))
vi.mock('../navigate-forca-url', () => ({ navigateForcaUrl }))

import { buildBrowserAddressBarSuggestions } from '@/components/browser-pane/assemble-chrome/address-bar/browser-address-bar-suggestions'
import { forcaGoRows, startBoxText } from '../../command-box/command-box-go'
import { parseCommandBoxQuery } from '../../command-box/command-box-query'
import { DEFAULT_WEB_SHORTCUTS } from '../../command-box/web-shortcuts'
import {
  goToTypedForcaAddress,
  isForcaPlaceAddress,
  typedForcaAddress
} from './typed-forca-address'

describe('typedForcaAddress', () => {
  it('takes one forca:// address, trimmed, in any case', () => {
    expect(typedForcaAddress('  forca://settings/appearance  ')).toBe('forca://settings/appearance')
    expect(typedForcaAddress('FORCA://tasks/FOR-12')).toBe('FORCA://tasks/FOR-12')
  })

  it('ignores web addresses, words and text around an address', () => {
    expect(typedForcaAddress('https://example.com')).toBeNull()
    expect(typedForcaAddress('settings')).toBeNull()
    expect(typedForcaAddress('open forca://settings')).toBeNull()
    expect(typedForcaAddress('forca://settings please')).toBeNull()
    expect(typedForcaAddress('')).toBeNull()
  })

  it('takes a local file:// link only when asked (the Start box), never a web address', () => {
    expect(typedForcaAddress('file:///tmp/notes.md')).toBeNull()
    expect(typedForcaAddress(' file:///tmp/notes.md#L4 ', { files: true })).toBe(
      'file:///tmp/notes.md#L4'
    )
    expect(typedForcaAddress('file://server/share/notes.md', { files: true })).toBeNull()
    expect(typedForcaAddress('https://example.com', { files: true })).toBeNull()
    expect(forcaGoRows('file:///tmp/notes.md')?.length).toBe(1)
  })

  it('tells a place from an address that names none', () => {
    expect(isForcaPlaceAddress('forca://settings')).toBe(true)
    expect(isForcaPlaceAddress('forca://nowhere-at-all')).toBe(false)
  })
})

describe('goToTypedForcaAddress', () => {
  beforeEach(() => navigateForcaUrl.mockClear())

  it('hands a forca:// address to the router', async () => {
    expect(goToTypedForcaAddress(' forca://tasks ')).toBe(true)
    await vi.waitFor(() => expect(navigateForcaUrl).toHaveBeenCalledWith('forca://tasks'))
  })

  it('leaves everything else to the caller', async () => {
    expect(goToTypedForcaAddress('example.com')).toBe(false)
    expect(goToTypedForcaAddress('https://example.com')).toBe(false)
    await Promise.resolve()
    expect(navigateForcaUrl).not.toHaveBeenCalled()
  })
})

describe('Start box', () => {
  const query = (text: string) => parseCommandBoxQuery({ text, shortcuts: DEFAULT_WEB_SHORTCUTS })

  it('reads the entry text with the command box off, and a plain word with it on', () => {
    expect(startBoxText('forca://tasks', null)).toBe('forca://tasks')
    expect(startBoxText('', query('forca://tasks'))).toBe('forca://tasks')
    expect(startBoxText('', query('!ls forca://tasks'))).toBeNull()
  })

  it('makes one "Go to" row for an address, marking one that names no place', () => {
    expect(forcaGoRows('forca://settings/appearance')).toEqual([
      {
        kind: 'forca',
        option: {
          id: 'forca-box:go',
          row: { kind: 'go', url: 'forca://settings/appearance', valid: true }
        }
      }
    ])
    const bad = forcaGoRows('forca://nowhere-at-all')?.[0]
    expect(bad?.kind === 'forca' && bad.option.row).toMatchObject({ kind: 'go', valid: false })
    expect(forcaGoRows('settings')).toBeNull()
    expect(forcaGoRows(null)).toBeNull()
  })
})

describe('browser address bar suggestions', () => {
  it('shows no rows for a forca:// address, so Enter cannot become a web search', () => {
    expect(
      buildBrowserAddressBarSuggestions({ browserUrlHistory: [], value: 'forca://settings' })
    ).toEqual([])
  })

  it('still suggests for web text', () => {
    expect(
      buildBrowserAddressBarSuggestions({ browserUrlHistory: [], value: 'example.com' }).length
    ).toBeGreaterThan(0)
  })
})
