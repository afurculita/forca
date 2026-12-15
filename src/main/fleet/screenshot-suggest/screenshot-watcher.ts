import { app, BrowserWindow, nativeImage } from 'electron'
import { watch, type FSWatcher } from 'node:fs'
import { join } from 'node:path'
import {
  FLEET_SCREENSHOT_CHANNELS,
  type FleetScreenshotEvent
} from '../../../shared/fleet/screenshot-suggest'
import { isNewScreenshot, screenshotFolder } from './screenshot-detect'

const THUMBNAIL_HEIGHT = 160
// The file appears before macOS finishes writing it and its attributes.
const SETTLE_MS = 400

function thumbnailOf(path: string): string | null {
  const image = nativeImage.createFromPath(path)
  return image.isEmpty()
    ? null
    : image.resize({ height: THUMBNAIL_HEIGHT, quality: 'good' }).toDataURL()
}

function broadcast(event: FleetScreenshotEvent): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(FLEET_SCREENSHOT_CHANNELS.screenshot, event)
    }
  }
}

/** Watches the macOS screenshot folder and offers each new screenshot to the chat. */
export function installScreenshotWatcher(): void {
  if (process.platform !== 'darwin') {
    return
  }
  const since = Date.now()
  const seen = new Set<string>()
  let watcher: FSWatcher | null = null
  void screenshotFolder().then((folder) => {
    try {
      watcher = watch(folder, (_event, name) => {
        if (!name) {
          return
        }
        const path = join(folder, name.toString())
        if (seen.has(path)) {
          return
        }
        setTimeout(() => {
          void isNewScreenshot(path, since).then((isScreenshot) => {
            if (isScreenshot && !seen.has(path)) {
              seen.add(path)
              broadcast({ path, thumbnail: thumbnailOf(path), at: Date.now() })
            }
          })
        }, SETTLE_MS)
      })
      watcher.on('error', () => watcher?.close())
    } catch {
      // A missing or unreadable folder only means no suggestions.
    }
  })
  app.on('will-quit', () => watcher?.close())
}
