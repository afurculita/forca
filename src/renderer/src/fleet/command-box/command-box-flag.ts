// Forca fork (fleet/plans/command-box.md, step 2): the FORCA_COMMAND_BOX switch. On by default since
// step 6; '0' under its key turns it off and brings back the plain search field. With it on, the
// Start box's field is the chat input, and it reads sigils (/ # ! =) and web keywords.
import { create } from 'zustand'

const KEY = 'forca.commandBox.on.v1'

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== '0'
  } catch {
    return true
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
