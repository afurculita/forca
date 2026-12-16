import { afterEach, describe, expect, it } from 'vitest'
import {
  SHARED_TERMINAL_READ_ONLY_MESSAGE,
  assertSharedTerminalWritable,
  isReadOnlySharedTerminal,
  resetReadOnlySharedTerminals,
  setReadOnlySharedTerminals
} from './read-only-terminals'

afterEach(() => resetReadOnlySharedTerminals())

describe('read-only shared terminals', () => {
  it('refuses agent input to a read-only shared terminal with a clear message', () => {
    setReadOnlySharedTerminals('wt', ['pty-1'])
    expect(() => assertSharedTerminalWritable('pty-1', 'programmatic')).toThrow(
      SHARED_TERMINAL_READ_ONLY_MESSAGE
    )
  })

  it('never blocks the person, other terminals, or a terminal the list no longer has', () => {
    setReadOnlySharedTerminals('wt', ['pty-1'])
    expect(() => assertSharedTerminalWritable('pty-1', 'desktop')).not.toThrow()
    expect(() => assertSharedTerminalWritable('pty-1', 'mobile')).not.toThrow()
    expect(() => assertSharedTerminalWritable('pty-2', 'programmatic')).not.toThrow()
    setReadOnlySharedTerminals('wt', [])
    expect(isReadOnlySharedTerminal('pty-1')).toBe(false)
  })

  it('keeps each workspace list separate', () => {
    setReadOnlySharedTerminals('a', ['pty-1'])
    setReadOnlySharedTerminals('b', ['pty-2'])
    setReadOnlySharedTerminals('a', [])
    expect(isReadOnlySharedTerminal('pty-1')).toBe(false)
    expect(isReadOnlySharedTerminal('pty-2')).toBe(true)
  })
})
