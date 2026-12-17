import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { ipcMain } from 'electron'
import { runProcess } from '@orca/process-host'
import { isTrustedBrowserRenderer } from '../../ipc/browser/browser-renderer-trust'
import {
  FLEET_OTHER_BROWSERS_CHANNELS,
  MAC_BROWSERS,
  openInAppArgs,
  type FleetOtherBrowser
} from '../../../shared/fleet/other-browsers'

// Forca fork (LOCAL-283): lists the browsers installed on this Mac and opens a page in one. The
// renderer sends a browser id, never a path; main looks the path up itself.

const OPEN_TIMEOUT_MS = 10_000

declare global {
  // Why: e2e must not launch a real browser; it reads the `open` arguments from here instead.
  var __forcaOpenedInBrowser: string[][] | undefined
}

function isE2E(): boolean {
  return process.env.ORCA_E2E_HEADLESS === '1' || process.env.ORCA_E2E_HEADFUL === '1'
}

async function isAppBundle(appPath: string): Promise<boolean> {
  try {
    return (await stat(appPath)).isDirectory()
  } catch {
    return false
  }
}

/** Installed browsers with their app paths. Empty on Linux and Windows for now. */
async function installedBrowsers(): Promise<(FleetOtherBrowser & { appPath: string })[]> {
  if (process.platform !== 'darwin') {
    return []
  }
  const folders = ['/Applications', join(homedir(), 'Applications')]
  const found = await Promise.all(
    MAC_BROWSERS.map(async ({ id, label, bundle }) => {
      for (const folder of folders) {
        const appPath = join(folder, bundle)
        if (await isAppBundle(appPath)) {
          return { id, label, appPath }
        }
      }
      return null
    })
  )
  return found.filter((browser) => browser !== null)
}

async function openInBrowser(browserId: string, url: string): Promise<boolean> {
  const browser = (await installedBrowsers()).find((entry) => entry.id === browserId)
  const args = browser ? openInAppArgs(browser.appPath, url) : null
  if (!args) {
    return false
  }
  if (isE2E()) {
    globalThis.__forcaOpenedInBrowser = [...(globalThis.__forcaOpenedInBrowser ?? []), args]
    return true
  }
  const result = await runProcess({ program: 'open', args, timeoutMs: OPEN_TIMEOUT_MS })
  return !result.timedOut && result.code === 0
}

export function registerOtherBrowsersIpc(): void {
  ipcMain.handle(FLEET_OTHER_BROWSERS_CHANNELS.list, async (event) =>
    isTrustedBrowserRenderer(event.sender)
      ? (await installedBrowsers()).map(({ id, label }) => ({ id, label }))
      : []
  )
  ipcMain.handle(
    FLEET_OTHER_BROWSERS_CHANNELS.open,
    (event, browserId: unknown, url: unknown) =>
      isTrustedBrowserRenderer(event.sender) &&
      typeof browserId === 'string' &&
      typeof url === 'string' &&
      openInBrowser(browserId, url)
  )
}
