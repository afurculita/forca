import { describe, expect, it } from 'vitest'
import { formatForcaUrlGo } from './forca-url-go'

describe('orca go', () => {
  it('says where it went, or that the text is no place', () => {
    expect(formatForcaUrlGo('forca://settings', { ok: true })).toBe(
      'Opened forca://settings in Forca.'
    )
    expect(formatForcaUrlGo('nope', { ok: false, reason: 'not-a-place' })).toContain(
      'nope is not a place in Forca.'
    )
  })
})
