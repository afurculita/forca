import { describe, expect, it } from 'vitest'
import {
  NO_TAB_NETWORK,
  isTabNetworkDefault,
  parseTabNetworkChange,
  speedConditions
} from './tab-network'

describe('tab network speed', () => {
  it('uses Chrome DevTools numbers and lifts every limit for no limit', () => {
    expect(speedConditions('slow-3g')).toEqual({
      offline: false,
      latency: 2_000,
      downloadThroughput: 50_000,
      uploadThroughput: 50_000
    })
    expect(speedConditions('offline').offline).toBe(true)
    expect(speedConditions(null)).toEqual({
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1
    })
  })

  it('keeps only valid fields of a change from the renderer', () => {
    expect(parseTabNetworkChange({ speed: 'fast-3g' })).toEqual({ speed: 'fast-3g' })
    expect(parseTabNetworkChange({ speed: null })).toEqual({ speed: null })
    expect(parseTabNetworkChange({ speed: '9g' })).toBeNull()
    expect(parseTabNetworkChange('slow-3g')).toBeNull()
    expect(parseTabNetworkChange(null)).toBeNull()
  })

  it('needs the debugger only while something is set', () => {
    expect(isTabNetworkDefault(NO_TAB_NETWORK)).toBe(true)
    expect(isTabNetworkDefault({ speed: '4g' })).toBe(false)
  })
})
