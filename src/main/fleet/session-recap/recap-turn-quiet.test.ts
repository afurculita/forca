import { describe, expect, it } from 'vitest'
import { isRecapOnlyTurn } from './recap-turn-quiet'

const state = (latestPrompt: string, kind: string | null = 'turn') => ({
  summary: { latestPrompt },
  latestRequest: kind === null ? null : { kind }
})

describe('isRecapOnlyTurn', () => {
  it('is quiet for a turn that only sent /recap', () => {
    expect(isRecapOnlyTurn(state('/recap'))).toBe(true)
    expect(isRecapOnlyTurn(state('  /Recap \n'))).toBe(true)
  })

  it('stays news for anything else', () => {
    expect(isRecapOnlyTurn(state('/recap the auth work'))).toBe(false)
    expect(isRecapOnlyTurn(state('please /recap'))).toBe(false)
    expect(isRecapOnlyTurn(state('fix the build'))).toBe(false)
    expect(isRecapOnlyTurn(state('/recap', 'refused-send'))).toBe(false)
    expect(isRecapOnlyTurn(state('/recap', null))).toBe(false)
  })
})
