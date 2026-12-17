import { describe, expect, it } from 'vitest'
import { laterTime, parseTaskTime } from './task-time'

describe('parseTaskTime', () => {
  it('reads a day as midnight UTC', () => {
    expect(parseTaskTime('2025-03-14')).toBe('2025-03-14T00:00:00.000Z')
  })

  it('reads a time with no zone as UTC', () => {
    expect(parseTaskTime('2025-03-14T09:30')).toBe('2025-03-14T09:30:00.000Z')
    expect(parseTaskTime('2025-03-14 09:30:15')).toBe('2025-03-14T09:30:15.000Z')
  })

  it('turns a zoned time into UTC', () => {
    expect(parseTaskTime('2025-03-14T09:30:00+02:00')).toBe('2025-03-14T07:30:00.000Z')
    expect(parseTaskTime('2025-03-14T09:30:00.123Z')).toBe('2025-03-14T09:30:00.123Z')
  })

  it('refuses days that do not exist and other text', () => {
    expect(parseTaskTime('2025-02-30')).toBeNull()
    expect(parseTaskTime('2025-13-01')).toBeNull()
    expect(parseTaskTime('yesterday')).toBeNull()
    expect(parseTaskTime('14/03/2025')).toBeNull()
    expect(parseTaskTime('')).toBeNull()
  })

  it('gives back its own output unchanged', () => {
    const iso = '2025-03-14T09:30:00.000Z'
    expect(parseTaskTime(iso)).toBe(iso)
  })
})

describe('laterTime', () => {
  it('picks the later ISO time', () => {
    expect(laterTime('2025-01-01T00:00:00.000Z', '2024-12-31T23:00:00.000Z')).toBe(
      '2025-01-01T00:00:00.000Z'
    )
  })
})
