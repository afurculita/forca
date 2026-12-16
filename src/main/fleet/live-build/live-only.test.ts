import { afterEach, describe, expect, it, vi } from 'vitest'
import { shouldApplyPreReadyAppName } from '../../startup/profile-startup/dev-instance-identity'
import { isFleetLiveOnly } from './live-only'

describe('isFleetLiveOnly', () => {
  it('needs both the flag and the live build folder', () => {
    expect(isFleetLiveOnly({ FORCA_LIVE_ONLY: '1', FORCA_LIVE_BUILD_DIR: '/x' })).toBe(true)
    expect(isFleetLiveOnly({ FORCA_LIVE_ONLY: '1' })).toBe(false)
    expect(isFleetLiveOnly({ FORCA_LIVE_BUILD_DIR: '/x' })).toBe(false)
  })
})

describe('shouldApplyPreReadyAppName', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('renames a dev build early, so it gets its own Keychain key', () => {
    vi.stubEnv('FORCA_LIVE_ONLY', '')
    expect(shouldApplyPreReadyAppName({ isDev: true })).toBe(true)
  })

  it('keeps the packaged Keychain key when the live build is the only Forca', () => {
    vi.stubEnv('FORCA_LIVE_ONLY', '1')
    vi.stubEnv('FORCA_LIVE_BUILD_DIR', '/x')
    expect(shouldApplyPreReadyAppName({ isDev: true })).toBe(false)
  })
})
