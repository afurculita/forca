import { describe, expect, it } from 'vitest'
import { DEFAULT_READING_PREFS, parseReadingPrefs } from './reading-prefs'

describe('parseReadingPrefs', () => {
  it('is on by default', () => {
    expect(parseReadingPrefs(null)).toEqual({ enabled: true, shaping: true })
  })

  it('reads saved switches', () => {
    expect(parseReadingPrefs('{"enabled":false,"shaping":false}')).toEqual({
      enabled: false,
      shaping: false
    })
  })

  it('keeps the default for a missing or wrong field', () => {
    expect(parseReadingPrefs('{"enabled":false,"shaping":"no"}')).toEqual({
      enabled: false,
      shaping: true
    })
  })

  it('reads broken data as the default', () => {
    expect(parseReadingPrefs('{not json')).toEqual(DEFAULT_READING_PREFS)
    expect(parseReadingPrefs('[1,2]')).toEqual({ enabled: true, shaping: true })
    expect(parseReadingPrefs('7')).toEqual(DEFAULT_READING_PREFS)
  })
})
