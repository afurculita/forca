import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app, ipcMain, webContents, type NativeImage, type WebContents } from 'electron'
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

const CAPTURE_TRIES = 6
const CAPTURE_RETRY_MS = 250

/**
 * A tab in the background draws for the shot without being shown once main holds its paint (the
 * way the agent's screenshots do); its first frame can take a moment, so an empty one is retried.
 */
async function capture(guest: WebContents): Promise<NativeImage | null> {
  const release = browserManager.paintHolds.holdPaintForCapture(guest.id)
  try {
    for (let attempt = 0; attempt < CAPTURE_TRIES && !guest.isDestroyed(); attempt += 1) {
      const image = await guest.capturePage(undefined, { stayHidden: true })
      if (!image.isEmpty()) {
        return image
      }
      guest.invalidate()
      await new Promise((resolve) => setTimeout(resolve, CAPTURE_RETRY_MS))
    }
    return null
  } finally {
    release()
  }
}

/**
 * One file per page and `stem`, written over on each use, so the folder never grows past the open
 * pages. The page check after agent edits (LOCAL-268) saves its before and after shots here too.
 */
export async function savePageScreenshot(
  guest: WebContents,
  stem: string
): Promise<{ file: string; image: NativeImage } | null> {
  try {
    const image = await capture(guest)
    if (!image) {
      return null
    }
    const dir = join(app.getPath('temp'), SHOT_DIR_NAME)
    await mkdir(dir, { recursive: true })
    const file = join(dir, `${stem.replace(/[^\w-]/g, '_')}.png`)
    await writeFile(file, image.toPNG())
    return { file, image }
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
        screenshotPath: (await savePageScreenshot(guest, `page-${browserPageId}`))?.file ?? null
      }
    }
  )
}
