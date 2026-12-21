// Forca fork: watches the Krisp folder and takes in each new call (fleet/plans/calls.md, phase 1).
import { app, BrowserWindow } from 'electron'
import { watch, type FSWatcher } from 'node:fs'
import { FLEET_CALLS_CHANNELS } from '../../../shared/fleet/calls/calls-config'
import { callsRoot, readCallsConfig } from './calls-store'
import {
  noteFleetCallsChanged,
  setFleetCallsChangedSink,
  setFleetCallsConfigHook
} from './calls-change-notify'
import { scanKrispFolder } from './krisp-scan'

// Krisp makes the folder, then writes transcript.txt a little later. Wait for it to settle.
const SETTLE_MS = 3000
// A safety net for missed watch events and for a folder made after start: look again when the
// person comes back to Forca, at most this often.
const REFOCUS_RESCAN_MS = 5 * 60 * 1000

function broadcastChanged(): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(FLEET_CALLS_CHANNELS.changed)
    }
  }
}

export function installCallsWatcher(): void {
  setFleetCallsChangedSink(broadcastChanged)
  let watcher: FSWatcher | null = null
  let watchedFolder: string | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  const scan = async (): Promise<void> => {
    const root = callsRoot()
    const config = await readCallsConfig(root)
    if (!config.krisp.enabled) {
      return
    }
    const result = await scanKrispFolder(root, config.krisp.folder)
    if (result.added.length > 0) {
      noteFleetCallsChanged(null)
    }
  }
  const scanSoon = (): void => {
    if (timer) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => void scan().catch(() => undefined), SETTLE_MS)
  }
  const watchFolder = async (): Promise<void> => {
    const config = await readCallsConfig(callsRoot())
    const folder = config.krisp.enabled ? config.krisp.folder : null
    if (folder === watchedFolder && watcher) {
      return
    }
    watcher?.close()
    watcher = null
    watchedFolder = folder
    if (!folder) {
      return
    }
    try {
      // Recursive: the transcript is written inside a new sub-folder.
      watcher = watch(folder, { recursive: true }, scanSoon)
      watcher.on('error', () => {
        watcher?.close()
        watcher = null
      })
    } catch {
      // The folder does not exist yet; the timed rescan tries again.
    }
  }
  setFleetCallsConfigHook(() => {
    void watchFolder().then(scanSoon)
  })

  let lastScan = Date.now()
  void watchFolder().then(() => scan().catch(() => undefined))
  app.on('browser-window-focus', () => {
    if (Date.now() - lastScan < REFOCUS_RESCAN_MS) {
      return
    }
    lastScan = Date.now()
    void watchFolder().then(() => scan().catch(() => undefined))
  })
  app.on('will-quit', () => watcher?.close())
}
