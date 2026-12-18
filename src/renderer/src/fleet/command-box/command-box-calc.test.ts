import { describe, expect, it } from 'vitest'
import { evaluateSum, formatSum } from './command-box-calc'

describe('evaluateSum', () => {
  it('does arithmetic with the usual order', () => {
    expect(evaluateSum('12*7')).toBe(84)
    expect(evaluateSum('2 + 3 * 4')).toBe(14)
    expect(evaluateSum('(2+3)^2 / 4')).toBe(6.25)
    expect(evaluateSum('2^3^2')).toBe(512)
    expect(evaluateSum('-3 + 10 % 4')).toBe(-1)
    expect(evaluateSum('.5 * 4')).toBe(2)
  })

  it('refuses anything that is not a whole sum', () => {
    expect(evaluateSum('')).toBeNull()
    expect(evaluateSum('2 +')).toBeNull()
    expect(evaluateSum('(1 + 2')).toBeNull()
    expect(evaluateSum('1 2')).toBeNull()
    expect(evaluateSum('alert(1)')).toBeNull()
    expect(evaluateSum('1/0')).toBeNull()
  })
})

describe('formatSum', () => {
  it('drops float noise', () => {
    expect(formatSum(0.1 + 0.2)).toBe('0.3')
    expect(formatSum(84)).toBe('84')
  })
})
