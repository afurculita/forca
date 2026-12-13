import { describe, expect, it } from 'vitest'
import { shouldStopTerminalDaemonOnQuit } from './dev-keep-terminals'

describe('shouldStopTerminalDaemonOnQuit', () => {
  it('keeps the daemon on a normal quit', () => {
    expect(shouldStopTerminalDaemonOnQuit(false, {})).toBe(false)
    expect(shouldStopTerminalDaemonOnQuit(false, { ORCA_DEV_KEEP_TERMINALS: '1' })).toBe(false)
  })

  it('stops the daemon on a dev stop, as upstream does', () => {
    expect(shouldStopTerminalDaemonOnQuit(true, {})).toBe(true)
    expect(shouldStopTerminalDaemonOnQuit(true, { ORCA_DEV_KEEP_TERMINALS: '0' })).toBe(true)
  })

  it('keeps the daemon on a dev stop when ORCA_DEV_KEEP_TERMINALS=1', () => {
    expect(shouldStopTerminalDaemonOnQuit(true, { ORCA_DEV_KEEP_TERMINALS: '1' })).toBe(false)
  })
})
