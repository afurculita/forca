import { describe, expect, it } from 'vitest'
import { defaultPrefix, keyNames, parseTaskKey, prefixProblem } from './task-keys'

describe('task keys', () => {
  it('reads a key in any case and drops leading zeros', () => {
    expect(parseTaskKey(' for-012 ')).toEqual({ prefix: 'FOR', id: '12' })
    expect(parseTaskKey('LOCAL-3')).toEqual({ prefix: 'LOCAL', id: '3' })
    expect(parseTaskKey('F-3')).toBeNull()
    expect(parseTaskKey('FOR12')).toBeNull()
  })

  it('names a task by its prefix, older prefixes, then LOCAL', () => {
    expect(keyNames({ prefix: 'FOR', old: ['FCA'] }, 7)).toEqual(['FOR-7', 'FCA-7', 'LOCAL-7'])
  })

  it('takes a default from the name, longer or changed on a clash', () => {
    expect(defaultPrefix('Forca', new Set())).toBe('FOR')
    expect(defaultPrefix('Forca', new Set(['FOR']))).toBe('FORC')
    expect(defaultPrefix('orca-dev 2', new Set())).toBe('ORC')
    expect(defaultPrefix('UI', new Set())).toBe('UI')
    expect(defaultPrefix('UI', new Set(['UI']))).toBe('UIA')
    expect(defaultPrefix('42', new Set())).toBe('PRJ')
    expect(defaultPrefix('Lo', new Set())).toBe('LO')
    expect(defaultPrefix('Local stuff', new Set())).toBe('LOC')
    expect(defaultPrefix('Local', new Set(['LOC', 'LOCA']))).toBe('LOA')
  })

  it('refuses a prefix that is not 2 to 6 letters, or LOCAL', () => {
    expect(prefixProblem('avo')).toBeNull()
    expect(prefixProblem('A')).toMatch(/2 to 6 letters/)
    expect(prefixProblem('AV0')).toMatch(/2 to 6 letters/)
    expect(prefixProblem('local')).toMatch(/LOCAL already/)
  })
})
