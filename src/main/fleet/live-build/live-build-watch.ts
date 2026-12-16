import { app, BrowserWindow, ipcMain } from 'electron'
import { readFileSync, watch, type FSWatcher } from 'node:fs'
import { join } from 'node:path'
import {
  FLEET_LIVE_BUILD_CHANNELS,
  FLEET_LIVE_RESTART_EXIT_CODE,
  FLEET_LIVE_STAMP_FILE,
  type FleetLiveBuildState,
  type FleetLiveStamp
} from '../../../shared/fleet/live-build'

/**
 * Forca fork: tells the windows when the live build (fleet/live.sh --build) has a newer build.
 * Does nothing unless FORCA_LIVE_BUILD_DIR names the build folder.
 */

function readStamp(dir: string): FleetLiveStamp | null {
  try {
    const stamp = JSON.parse(readFileSync(join(dir, FLEET_LIVE_STAMP_FILE), 'utf8')) as unknown
    if (
      stamp &&
      typeof stamp === 'object' &&
      'main' in stamp &&
      'preload' in stamp &&
      'renderer' in stamp
    ) {
      return stamp as FleetLiveStamp
    }
  } catch {
    // No build yet, or the builder is between writes; the next change reads it again.
  }
  return null
}

export function installFleetLiveBuildWatch(): void {
  const dir = process.env.FORCA_LIVE_BUILD_DIR
  const mainLoaded = dir ? (readStamp(dir)?.main ?? null) : null
  let latest = dir ? readStamp(dir) : null
  const state = (): FleetLiveBuildState => ({ latest, mainLoaded })

  ipcMain.handle(FLEET_LIVE_BUILD_CHANNELS.state, () => state())
  ipcMain.handle(FLEET_LIVE_BUILD_CHANNELS.restart, () => {
    if (!dir) {
      return
    }
    // Quit as usual (sessions save), then leave with the code fleet/live.sh restarts on.
    app.once('quit', () => app.exit(FLEET_LIVE_RESTART_EXIT_CODE))
    app.quit()
  })
  if (!dir) {
    return
  }

  let watcher: FSWatcher | null = null
  try {
    // The builder replaces stamp.json by renaming a new file over it, so watch the folder.
    watcher = watch(dir, (_event, fileName) => {
      if (fileName !== FLEET_LIVE_STAMP_FILE) {
        return
      }
      const next = readStamp(dir)
      if (!next || JSON.stringify(next) === JSON.stringify(latest)) {
        return
      }
      latest = next
      for (const window of BrowserWindow.getAllWindows()) {
        if (!window.isDestroyed()) {
          window.webContents.send(FLEET_LIVE_BUILD_CHANNELS.changed, state())
        }
      }
    })
  } catch (error) {
    console.error('[fleet live-build] cannot watch the build folder', error)
  }
  app.once('will-quit', () => watcher?.close())
}
