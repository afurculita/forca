// Forca fork (fleet/plans/command-box.md, step 2): the FORCA_COMMAND_BOX switch. Off by default
// until step 6. With it on, the Start box reads sigils (/ # ! =) and web keywords.
import { create } from 'zustand'

const KEY = 'forca.commandBox.on.v1'

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const useCommandBoxFlag = create<{ on: boolean }>(() => ({ on: read() }))

/** Turns the command box on or off; kept across restarts. */
export function setCommandBoxOn(on: boolean): void {
  try {
    window.localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    // Private storage can refuse; the switch still works until a restart.
  }
  useCommandBoxFlag.setState({ on })
}

// e2e tests (and people trying it early) turn it on without a restart.
Object.assign(window, { __forcaCommandBox: { setOn: setCommandBoxOn } })
