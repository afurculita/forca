// Forca fork (LOCAL-279): quick page toggles for one browser tab: light or dark scheme, reduced
// motion, high contrast and language. They ride on the tab's network settings, so the same
// debugger lease, change events and address-bar chips carry them.

export type TabColorScheme = 'light' | 'dark'

export type TabEmulation = {
  /** Null: the site's own Appearance setting (or none) applies. */
  colorScheme: TabColorScheme | null
  reducedMotion: boolean
  /** `forced-colors: active`, the media query Windows high contrast sets. */
  forcedColors: boolean
  /** A BCP 47 tag such as `de-DE`; null keeps the app's language. */
  locale: string | null
}

export const NO_TAB_EMULATION: TabEmulation = {
  colorScheme: null,
  reducedMotion: false,
  forcedColors: false,
  locale: null
}

/** The languages the menu offers, a mix of scripts, plural rules and right-to-left. */
export const TAB_LOCALES = [
  'en-US',
  'en-GB',
  'de-DE',
  'fr-FR',
  'es-ES',
  'pt-BR',
  'ja-JP',
  'zh-CN',
  'ar-EG'
] as const

export type MediaFeature = { name: string; value: string }

export function isTabEmulationDefault(emulation: TabEmulation): boolean {
  return (
    emulation.colorScheme === null &&
    !emulation.reducedMotion &&
    !emulation.forcedColors &&
    emulation.locale === null
  )
}

/** A language tag: letters, digits and dashes, starting with a 2-3 letter language. */
export function normalizeLocale(value: string): string | null {
  const tag = value.trim()
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(tag)) {
    return null
  }
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? null
  } catch {
    return null
  }
}

/**
 * Every feature, each sent even when off: `Emulation.setEmulatedMedia` replaces the whole set,
 * so an empty value is how one is cleared. `siteScheme` is what Orca's per-site Appearance asks for.
 */
export function mediaFeatures(emulation: TabEmulation, siteScheme: string): MediaFeature[] {
  return [
    { name: 'prefers-color-scheme', value: emulation.colorScheme ?? siteScheme },
    { name: 'prefers-reduced-motion', value: emulation.reducedMotion ? 'reduce' : '' },
    { name: 'forced-colors', value: emulation.forcedColors ? 'active' : '' }
  ]
}

/** `de-DE` → `de-DE,de;q=0.9`, so servers that only know `de` still match. */
export function acceptLanguage(locale: string): string {
  const base = locale.split('-')[0]
  return base && base !== locale ? `${locale},${base};q=0.9` : locale
}

/** The renderer's value, checked field by field. Null when anything is off. */
export function parseTabEmulation(value: unknown): TabEmulation | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const colorScheme = 'colorScheme' in value ? value.colorScheme : null
  const reducedMotion = 'reducedMotion' in value ? value.reducedMotion : false
  const forcedColors = 'forcedColors' in value ? value.forcedColors : false
  const rawLocale = 'locale' in value ? value.locale : null
  if (colorScheme !== null && colorScheme !== 'light' && colorScheme !== 'dark') {
    return null
  }
  if (typeof reducedMotion !== 'boolean' || typeof forcedColors !== 'boolean') {
    return null
  }
  if (rawLocale !== null && typeof rawLocale !== 'string') {
    return null
  }
  const locale = rawLocale === null ? null : normalizeLocale(rawLocale)
  if (rawLocale !== null && locale === null) {
    return null
  }
  return { colorScheme, reducedMotion, forcedColors, locale }
}
