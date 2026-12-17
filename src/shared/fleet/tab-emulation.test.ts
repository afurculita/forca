import { describe, expect, it } from 'vitest'
import {
  NO_TAB_EMULATION,
  acceptLanguage,
  isTabEmulationDefault,
  mediaFeatures,
  normalizeLocale,
  parseTabEmulation
} from './tab-emulation'
import { isTabNetworkDefault, NO_TAB_NETWORK, parseTabNetworkChange } from './tab-network'

describe('tab page toggles', () => {
  it('sends every media feature, empty when off, and keeps the site scheme unless the tab sets one', () => {
    expect(mediaFeatures(NO_TAB_EMULATION, 'dark')).toEqual([
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value: '' },
      { name: 'forced-colors', value: '' }
    ])
    expect(
      mediaFeatures(
        { ...NO_TAB_EMULATION, colorScheme: 'light', reducedMotion: true, forcedColors: true },
        'dark'
      )
    ).toEqual([
      { name: 'prefers-color-scheme', value: 'light' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
      { name: 'forced-colors', value: 'active' }
    ])
  })

  it('checks languages and builds the Accept-Language header', () => {
    expect(normalizeLocale(' de-de ')).toBe('de-DE')
    expect(normalizeLocale('en')).toBe('en')
    expect(normalizeLocale('not a tag')).toBeNull()
    expect(normalizeLocale('de-DE;q=1')).toBeNull()
    expect(acceptLanguage('de-DE')).toBe('de-DE,de;q=0.9')
    expect(acceptLanguage('en')).toBe('en')
  })

  it('refuses a bad value from the renderer', () => {
    expect(parseTabEmulation({ ...NO_TAB_EMULATION, colorScheme: 'dark' })).toEqual({
      ...NO_TAB_EMULATION,
      colorScheme: 'dark'
    })
    expect(parseTabEmulation({ ...NO_TAB_EMULATION, colorScheme: 'blue' })).toBeNull()
    expect(parseTabEmulation({ ...NO_TAB_EMULATION, reducedMotion: 'yes' })).toBeNull()
    expect(parseTabEmulation({ ...NO_TAB_EMULATION, locale: 'x y' })).toBeNull()
    expect(parseTabNetworkChange({ emulation: { ...NO_TAB_EMULATION, locale: 'fr-fr' } })).toEqual({
      emulation: { ...NO_TAB_EMULATION, locale: 'fr-FR' }
    })
    expect(parseTabNetworkChange({ emulation: 'dark' })).toBeNull()
  })

  it('holds the debugger only while a toggle is on', () => {
    expect(isTabEmulationDefault(NO_TAB_EMULATION)).toBe(true)
    expect(isTabNetworkDefault(NO_TAB_NETWORK)).toBe(true)
    expect(
      isTabNetworkDefault({
        ...NO_TAB_NETWORK,
        emulation: { ...NO_TAB_EMULATION, reducedMotion: true }
      })
    ).toBe(false)
  })
})
