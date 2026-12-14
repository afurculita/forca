import { describe, expect, it } from 'vitest'
import { REPO_COLORS } from '../../../../shared/repository/appearance/repo-badge-color'
import { colorsForGreySpaces, contrastBetween, readableTextOn } from './space-colors'

describe('space colours', () => {
  it('gives grey projects distinct colours, skipping ones already taken', () => {
    const colors = colorsForGreySpaces([
      { id: 'a', badgeColor: '#737373' },
      { id: 'b', badgeColor: '#ef4444' },
      { id: 'c', badgeColor: '#737373' },
      { id: 'd', badgeColor: '#737373' }
    ])
    expect([...colors.keys()]).toEqual(['a', 'c', 'd'])
    const picked = [...colors.values()]
    expect(new Set(picked).size).toBe(3)
    expect(picked).not.toContain('#ef4444')
    expect(picked).not.toContain('#737373')
    expect(colorsForGreySpaces([{ id: 'a', badgeColor: '#737373' }], new Set(['z'])).size).toBe(0)
  })

  it('keeps the letter on every palette colour readable', () => {
    for (const color of REPO_COLORS) {
      expect(contrastBetween(color, readableTextOn(color))).toBeGreaterThanOrEqual(4.5)
    }
  })
})
