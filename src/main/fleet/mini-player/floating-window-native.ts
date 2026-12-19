// Forca fork: the Mac add-on that moves and joins Forca's own floating windows
// (native/macos-floating-window). Chromium's picture-in-picture window has no Electron handle, so
// the mini player reaches it by its window number. Without the add-on every call returns false.
import { app } from 'electron'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import type { Box } from '../../../shared/fleet/mini-player/mini-player'

type FloatingWindowAddon = {
  setFrame: (windowNumber: number, x: number, y: number, width: number, height: number) => boolean
  join: (parentNumber: number, childNumber: number) => boolean
  unjoin: (childNumber: number) => boolean
  mouseDown: () => boolean
}

const requireNative = createRequire(import.meta.url)
let addon: FloatingWindowAddon | null | undefined

function isAddon(value: unknown): value is FloatingWindowAddon {
  return (
    typeof value === 'object' &&
    value !== null &&
    'setFrame' in value &&
    typeof value.setFrame === 'function' &&
    'join' in value &&
    typeof value.join === 'function' &&
    'unjoin' in value &&
    typeof value.unjoin === 'function' &&
    'mouseDown' in value &&
    typeof value.mouseDown === 'function'
  )
}

function load(): FloatingWindowAddon | null {
  if (addon !== undefined) {
    return addon
  }
  addon = null
  if (process.platform !== 'darwin') {
    return addon
  }
  try {
    const loaded: unknown = requireNative(
      join(
        app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'out/native'),
        'forca_floating_window.node'
      )
    )
    addon = isAddon(loaded) ? loaded : null
  } catch (error) {
    console.warn('[mini-player] Could not load the floating window add-on:', error)
  }
  return addon
}

/** Moves and sizes one of Forca's windows by its Mac window number. */
export function setFloatingWindowFrame(windowNumber: number, box: Box): boolean {
  return load()?.setFrame(windowNumber, box.x, box.y, box.width, box.height) ?? false
}

/** Makes the child window move along while the parent is dragged. */
export function joinFloatingWindows(parentNumber: number, childNumber: number): boolean {
  return load()?.join(parentNumber, childNumber) ?? false
}

export function unjoinFloatingWindow(childNumber: number): boolean {
  return load()?.unjoin(childNumber) ?? false
}

/** True while a mouse button is held; unknown counts as held, so nothing snaps. */
export function isMouseDown(): boolean {
  return load()?.mouseDown() ?? true
}
