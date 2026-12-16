import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app, ipcMain, webContents, type WebContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import {
  FLEET_PAGE_ERROR_CHANNELS,
  type FleetPageErrorReport
} from '../../../shared/fleet/page-errors'

// Forca fork (LOCAL-265): what "Fix with agent" hands the room's agent about a local page: its
// address, its last console errors and failed requests (kept by page-errors.ts), and a screenshot
// saved where the agent can open it.

type KeptErrors = Pick<FleetPageErrorReport, 'consoleErrors' | 'failedRequests'>

const SHOT_DIR_NAME = 'forca-fix-with-agent'

/** One file per page, written over on each use, so the folder never grows past the open pages. */
async function saveScreenshot(guest: WebContents, browserPageId: string): Promise<string | null> {
  try {
    // A tab in the background still draws for the shot without being shown.
    const image = await guest.capturePage(undefined, { stayHidden: true })
    if (image.isEmpty()) {
      return null
    }
    const dir = join(app.getPath('temp'), SHOT_DIR_NAME)
    await mkdir(dir, { recursive: true })
    const file = join(dir, `page-${browserPageId.replace(/[^\w-]/g, '_')}.png`)
    await writeFile(file, image.toPNG())
    return file
  } catch {
    return null
  }
}

export function installPageErrorReport(kept: (webContentsId: number) => KeptErrors): void {
  ipcMain.handle(
    FLEET_PAGE_ERROR_CHANNELS.report,
    async (_event, browserPageId: unknown): Promise<FleetPageErrorReport | null> => {
      if (typeof browserPageId !== 'string') {
        return null
      }
      const id = browserManager.getGuestWebContentsId(browserPageId)
      const guest = id === null ? undefined : webContents.fromId(id)
      if (id === null || !guest || guest.isDestroyed()) {
        return null
      }
      return {
        url: guest.getURL(),
        title: guest.getTitle(),
        ...kept(id),
        screenshotPath: await saveScreenshot(guest, browserPageId)
      }
    }
  )
}
