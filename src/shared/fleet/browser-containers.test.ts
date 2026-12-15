import { describe, expect, it } from 'vitest'
import { normalizeContainerLook, parseContainerList } from './browser-containers'

describe('parseContainerList', () => {
  it('keeps valid entries and drops malformed, duplicate and chained ones', () => {
    const work = {
      id: 'c1',
      parentProfileId: 'default',
      name: ' Work ',
      color: '#ea580c',
      icon: '💼'
    }
    expect(
      parseContainerList({
        containers: [
          work,
          { ...work, name: 'Copy' },
          { id: 'c2', parentProfileId: 'default', name: 'Bad color', color: 'red' },
          { id: 'c3', parentProfileId: 'default', name: '', color: '#000000' },
          { id: 'c4', parentProfileId: 'c1', name: 'Nested', color: '#000000' },
          { id: 'c5', parentProfileId: 'c5', name: 'Self', color: '#000000' },
          { id: 'c6', parentProfileId: 'p2', name: 'Bank\u0000', color: '#000000' },
          'junk'
        ]
      })
    ).toEqual([
      { id: 'c1', parentProfileId: 'default', name: 'Work', color: '#ea580c', icon: '💼' }
    ])
    expect(parseContainerList(null)).toEqual([])
    expect(parseContainerList({ containers: 'x' })).toEqual([])
  })

  it('rejects looks without a usable name or hex color', () => {
    expect(normalizeContainerLook({ name: 'x'.repeat(41), color: '#000000' })).toBeNull()
    expect(normalizeContainerLook({ name: 'Ok', color: '#00000' })).toBeNull()
    expect(normalizeContainerLook({ name: 'Ok', color: '#00AA00', icon: 3 })).toEqual({
      name: 'Ok',
      color: '#00AA00',
      icon: ''
    })
  })
})
