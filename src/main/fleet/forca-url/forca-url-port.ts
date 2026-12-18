// Forca fork (FOR-424): the runtime's way to send the desktop window to a place (`orca go <url>`).
// The desktop fills it in once ready (registerForcaUrlIpc); the runtime never imports Electron, and
// a headless server leaves it empty.
import type { ForcaUrlOpenResult } from '../../../shared/fleet/forca-url/forca-url-ipc'
import { InvalidArgumentError } from '../../runtime/rpc/rpc-argument-errors'

let opener: ((url: string) => ForcaUrlOpenResult) | null = null

export function setForcaUrlOpener(open: (url: string) => ForcaUrlOpenResult): void {
  opener = open
}

export function openForcaUrlOnHost(url: string): ForcaUrlOpenResult {
  if (!opener) {
    throw new InvalidArgumentError('This Orca host has no app window. Run it on the desktop app.')
  }
  return opener(url)
}
