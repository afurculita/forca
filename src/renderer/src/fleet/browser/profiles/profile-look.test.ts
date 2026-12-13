import { describe, expect, it } from 'vitest'
import {
  defaultProfileLook,
  normalizeProfileLook,
  profileDisplayName,
  resolveProfileLook
} from './profile-look'
import { parseForcaProfileData } from './profile-store'

describe('profile look', () => {
  it('gives Default a globe and other profiles a stable color', () => {
    expect(defaultProfileLook('default')).toEqual({ color: '#64748b', emoji: '🌐' })
    expect(defaultProfileLook('abc')).toEqual(defaultProfileLook('abc'))
    expect(defaultProfileLook('abc').emoji).toBe('')
  })

  it('prefers a saved look', () => {
    const looks = { a: { color: '#123456', emoji: '💼' } }
    expect(resolveProfileLook(looks, 'a')).toBe(looks.a)
    expect(resolveProfileLook(looks, 'b')).toEqual(defaultProfileLook('b'))
  })

  it('drops looks that are unsafe to render', () => {
    expect(normalizeProfileLook(null)).toBeNull()
    expect(normalizeProfileLook({ color: 'red', emoji: 'x' })).toBeNull()
    expect(normalizeProfileLook({ color: '#AABBCC', emoji: ' 🧪 ', name: '  Work ' })).toEqual({
      color: '#AABBCC',
      emoji: '🧪',
      name: 'Work'
    })
    expect(normalizeProfileLook({ color: '#aabbcc', emoji: 5 })).toEqual({
      color: '#aabbcc',
      emoji: ''
    })
  })

  it('shows the Forca name when one is set', () => {
    expect(profileDisplayName(undefined, 'Label')).toBe('Label')
    expect(profileDisplayName({ color: '#000000', emoji: '', name: 'Mine' }, 'Label')).toBe('Mine')
  })
})

describe('profile store data', () => {
  it('reads saved data and drops anything malformed', () => {
    expect(parseForcaProfileData('nope')).toEqual(parseForcaProfileData(null))
    const parsed = parseForcaProfileData({
      looks: { a: { color: '#111111', emoji: '🚀' }, b: { color: 'nope' } }
    })
    expect(parsed.looks).toEqual({ a: { color: '#111111', emoji: '🚀' } })
  })

  it('keeps the last start choice and asked marks, defaulting to copy', () => {
    expect(parseForcaProfileData(null).lastStart).toBe('copy')
    const parsed = parseForcaProfileData({
      lastStart: 'import',
      askedProfiles: { p1: 'asked', p2: 3 },
      workspacePicks: { w1: 'p1', w2: '' }
    })
    expect(parsed.lastStart).toBe('import')
    expect(parsed.askedProfiles).toEqual({ p1: 'asked' })
    expect(parsed.workspacePicks).toEqual({ w1: 'p1' })
    expect(parseForcaProfileData({ lastStart: 'bogus' }).lastStart).toBe('copy')
  })
})
