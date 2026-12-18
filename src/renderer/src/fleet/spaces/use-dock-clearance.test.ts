import { describe, expect, it } from 'vitest'
import { dockClearance } from './use-dock-clearance'

describe('dockClearance', () => {
  it('is the distance from the dock top to the window bottom', () => {
    expect(dockClearance(840.4, 900)).toBe(60)
  })

  it('is never negative', () => {
    expect(dockClearance(950, 900)).toBe(0)
  })
})
