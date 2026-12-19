// Forca fork: where Forca's left and right sidebars are on screen, so the mini player can pin to
// one (fleet/plans/media-player.md, step 4). The main window's page knows; main asks it.
import type { Box } from '../../../shared/fleet/mini-player/mini-player'
import type { Sidebars } from '../../../shared/fleet/mini-player/mini-player-place'
import { mainWindow } from '../../window/app-window-registry'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const NO_SIDEBARS: Sidebars = { left: null, right: null }

// Reads the two sidebars' boxes in the main window; closed or hidden ones come back null.
const SIDEBAR_SCRIPT = `(() => {
  const box = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return r.width >= 120 && r.height >= 160 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null
  }
  return {
    left: box(document.querySelector('[data-sidebar-content-shell]:not([aria-hidden])')),
    right: box(document.querySelector('[data-right-sidebar-open] [data-right-sidebar-panel-column]'))
  }
})()`

export async function readSidebars(): Promise<Sidebars> {
  const main = mainWindow()
  if (!main || main.isDestroyed() || !main.isVisible() || main.isMinimized()) {
    return NO_SIDEBARS
  }
  try {
    const raw: unknown = await main.webContents.executeJavaScript(SIDEBAR_SCRIPT, false)
    if (!isRecord(raw) || main.isDestroyed()) {
      return NO_SIDEBARS
    }
    const content = main.getContentBounds()
    const zoom = main.webContents.getZoomFactor()
    const toScreen = (value: unknown): Box | null => {
      if (!isRecord(value)) {
        return null
      }
      const { x, y, width, height } = value
      if (
        typeof x !== 'number' ||
        typeof y !== 'number' ||
        typeof width !== 'number' ||
        typeof height !== 'number'
      ) {
        return null
      }
      return {
        x: Math.round(content.x + x * zoom),
        y: Math.round(content.y + y * zoom),
        width: Math.round(width * zoom),
        height: Math.round(height * zoom)
      }
    }
    return { left: toScreen(raw.left), right: toScreen(raw.right) }
  } catch {
    return NO_SIDEBARS
  }
}
