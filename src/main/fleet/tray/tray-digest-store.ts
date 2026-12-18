// Forca fork: the last "who needs you" the window sent, for the menu bar menu.
import { EMPTY_TRAY_DIGEST, type TrayDigest } from '../../../shared/fleet/tray/tray-digest'

let digest: TrayDigest = EMPTY_TRAY_DIGEST

export function currentTrayDigest(): TrayDigest {
  return digest
}

/** True when the menu must be built again. */
export function setTrayDigest(next: TrayDigest): boolean {
  if (JSON.stringify(next) === JSON.stringify(digest)) {
    return false
  }
  digest = next
  return true
}
