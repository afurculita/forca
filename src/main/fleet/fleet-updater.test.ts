import { beforeEach, describe, expect, it, vi } from 'vitest'

const electronApp = vi.hoisted(() => ({ isPackaged: true, version: '1.4.308' }))

vi.mock('electron', () => ({
  app: {
    get isPackaged() {
      return electronApp.isPackaged
    },
    getVersion: () => electronApp.version
  }
}))

import { isOfficialUpdaterEnabled } from './fleet-updater'

// Why: a fork build must never let the official updater swap it for an official release,
// while an official build (same code, no fleet mark) must keep updating normally.
describe('isOfficialUpdaterEnabled', () => {
  beforeEach(() => {
    electronApp.isPackaged = true
    electronApp.version = '1.4.308'
  })

  it('keeps updates on for an official packaged build', () => {
    expect(isOfficialUpdaterEnabled()).toBe(true)
  })

  it('turns updates off for a fleet fork build', () => {
    electronApp.version = '1.4.309-fleet.1765550000.a55eafe89'
    expect(isOfficialUpdaterEnabled()).toBe(false)
  })

  it('turns updates off for an unpackaged dev build, as upstream does', () => {
    electronApp.isPackaged = false
    expect(isOfficialUpdaterEnabled()).toBe(false)
  })
})
