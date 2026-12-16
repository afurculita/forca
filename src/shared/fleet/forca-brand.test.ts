import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createOrcaI18n } from '../i18n/orca-i18n-instance'
import { forcaBrandText } from './forca-brand'

describe('forcaBrandText', () => {
  it('says Forca where the text says Orca', () => {
    expect(forcaBrandText('Orca could not start')).toBe('Forca could not start')
    expect(forcaBrandText('Quit Orca Dev')).toBe('Quit Forca Dev')
    expect(forcaBrandText("Orca's settings, Orca-wide")).toBe("Forca's settings, Forca-wide")
  })

  it('keeps commands, links, paths and words that only contain orca', () => {
    expect(forcaBrandText('run orca status')).toBe('run orca status')
    expect(forcaBrandText('orca://open and ~/orca')).toBe('orca://open and ~/orca')
    expect(forcaBrandText('Forca and Orcas')).toBe('Forca and Orcas')
  })
})

describe('translation', () => {
  beforeAll(() => vi.stubEnv('FORCA_BRAND_IN_TESTS', '1'))
  afterAll(() => vi.unstubAllEnvs())

  const { translate } = createOrcaI18n({
    loadCatalog: () => undefined,
    englishResources: { known: 'Welcome to Orca' }
  })

  it('leaves text alone in other unit tests', () => {
    vi.stubEnv('FORCA_BRAND_IN_TESTS', '')
    expect(translate('missing.off', 'Orca is here')).toBe('Orca is here')
    vi.stubEnv('FORCA_BRAND_IN_TESTS', '1')
  })

  it('renames catalog text, inline defaults and interpolated text', () => {
    expect(translate('known', 'unused')).toBe('Welcome to Forca')
    expect(translate('missing.key', 'Orca is still running')).toBe('Forca is still running')
    expect(translate('missing.count', 'Orca has {{n}} tabs', { n: 3 })).toBe('Forca has 3 tabs')
  })
})
