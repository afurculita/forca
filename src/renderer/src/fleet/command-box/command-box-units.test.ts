import { describe, expect, it } from 'vitest'
import { convertUnits } from './command-box-units'
import { commandBoxPlan } from './command-box-rows'
import { parseCommandBoxQuery } from './command-box-query'

describe('units in =', () => {
  it('converts between units that measure the same thing', () => {
    expect(convertUnits('3 km in mi')).toBe('1.86411 mi')
    expect(convertUnits('10 miles to km')).toBe('16.0934 km')
    expect(convertUnits('2 h in min')).toBe('120 min')
    expect(convertUnits('5 kg as lb')).toBe('11.0231 lb')
    expect(convertUnits('1 GiB in MB')).toBe('1073.74 MB')
    expect(convertUnits('100 km/h in mph')).toBe('62.1371 mph')
    expect(convertUnits('2 cups in ml')).toBe('473.176 ml')
  })

  it('converts temperatures through their offsets', () => {
    expect(convertUnits('72 f to c')).toBe('22.2222 °C')
    expect(convertUnits('100 C in F')).toBe('212 °F')
    expect(convertUnits('0 c in k')).toBe('273.15 K')
  })

  it('takes a sum as the amount, and a bare unit as one', () => {
    expect(convertUnits('(2+3)*2 km in m')).toBe('10000 m')
    expect(convertUnits('mi in km')).toBe('1.60934 km')
  })

  it('refuses units that do not match, unknown units and plain sums', () => {
    expect(convertUnits('3 km in kg')).toBeNull()
    expect(convertUnits('3 parsecs in km')).toBeNull()
    expect(convertUnits('3 + 4')).toBeNull()
    expect(convertUnits('rm -rf in km')).toBeNull()
  })

  it('answers in the = row', () => {
    const plan = commandBoxPlan(parseCommandBoxQuery({ text: '=3 km in mi', shortcuts: [] }), {
      roomHasChat: false
    })
    expect(plan.lead[0]).toMatchObject({ kind: 'calc', value: '1.86411 mi' })
  })
})
