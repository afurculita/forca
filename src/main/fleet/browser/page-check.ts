import { ipcMain, webContents, type WebContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import {
  FLEET_PAGE_CHECK_CHANNELS,
  type FleetPageCheckResult,
  type FleetPageShot
} from '../../../shared/fleet/page-check'
import type { FleetPageErrorReport } from '../../../shared/fleet/page-errors'
import { currentBuildStatus } from './build-status'
import { savePageScreenshot } from './page-error-report'
import { worktreeFingerprint } from './worktree-fingerprint'

// Forca fork (LOCAL-268): the page check after an agent's turn. The renderer decides when (a turn
// that changed files ended); this reloads the page, waits for it to settle, and reports the errors
// page-errors.ts kept since the reload, the build status and a screenshot.

type KeptErrors = Pick<FleetPageErrorReport, 'consoleErrors' | 'failedRequests'>

const THUMBNAIL_WIDTH = 480
// A dev server needs a moment to see the agent's last write and rebuild.
const BEFORE_RELOAD_MS = 800
const MAX_BUILD_WAIT_MS = 10_000
const LOAD_TIMEOUT_MS = 15_000
// Scripts run and requests fail a little after the load event.
const SETTLE_MS = 1_500

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

function guestFor(browserPageId: unknown): WebContents | null {
  if (typeof browserPageId !== 'string') {
    return null
  }
  const id = browserManager.getGuestWebContentsId(browserPageId)
  const guest = id === null ? undefined : webContents.fromId(id)
  return guest && !guest.isDestroyed() ? guest : null
}

async function shot(guest: WebContents, stem: string): Promise<FleetPageShot | null> {
  const saved = await savePageScreenshot(guest, stem)
  if (!saved) {
    return null
  }
  const small = saved.image.resize({ width: THUMBNAIL_WIDTH, quality: 'good' })
  return {
    path: saved.file,
    thumbnail: small.isEmpty()
      ? null
      : `data:image/jpeg;base64,${small.toJPEG(75).toString('base64')}`
  }
}

async function whileBuilding(guest: WebContents): Promise<void> {
  const until = Date.now() + MAX_BUILD_WAIT_MS
  while (!guest.isDestroyed() && currentBuildStatus(guest.id)?.state === 'building') {
    if (Date.now() > until) {
      return
    }
    await sleep(200)
  }
}

/** Resolves once the reload finished or failed, or after a timeout. */
function reloadAndWait(guest: WebContents): Promise<void> {
  return new Promise((resolve) => {
    const done = (): void => {
      clearTimeout(timer)
      guest.removeListener('did-finish-load', done)
      guest.removeListener('did-fail-load', done)
      guest.removeListener('destroyed', done)
      resolve()
    }
    const timer = setTimeout(done, LOAD_TIMEOUT_MS)
    guest.once('did-finish-load', done)
    guest.once('did-fail-load', done)
    guest.once('destroyed', done)
    guest.reload()
  })
}

const running = new Map<number, Promise<FleetPageCheckResult | null>>()

async function check(
  guest: WebContents,
  browserPageId: string,
  kept: (webContentsId: number) => KeptErrors
): Promise<FleetPageCheckResult | null> {
  await sleep(BEFORE_RELOAD_MS)
  await whileBuilding(guest)
  if (guest.isDestroyed()) {
    return null
  }
  // A page in a background tab keeps drawing and running through the reload, so it settles and
  // can be photographed like one in view.
  const release = browserManager.paintHolds.holdPaintForCapture(guest.id)
  try {
    await reloadAndWait(guest)
    await sleep(SETTLE_MS)
    await whileBuilding(guest)
    if (guest.isDestroyed()) {
      return null
    }
    const errors = kept(guest.id)
    return {
      url: guest.getURL(),
      title: guest.getTitle(),
      consoleErrors: [...errors.consoleErrors],
      failedRequests: [...errors.failedRequests],
      build: currentBuildStatus(guest.id),
      after: await shot(guest, `check-${browserPageId}-after`)
    }
  } finally {
    release()
  }
}

export function installPageCheck(kept: (webContentsId: number) => KeptErrors): void {
  ipcMain.handle(FLEET_PAGE_CHECK_CHANNELS.shot, async (_event, browserPageId, label) => {
    const guest = guestFor(browserPageId)
    if (!guest || typeof label !== 'string' || !/^\w+$/.test(label)) {
      return null
    }
    return shot(guest, `check-${String(browserPageId)}-${label}`)
  })
  ipcMain.handle(FLEET_PAGE_CHECK_CHANNELS.check, (_event, browserPageId) => {
    const guest = guestFor(browserPageId)
    if (!guest || typeof browserPageId !== 'string') {
      return null
    }
    // Two agents ending at once share one reload of the page.
    const pending = running.get(guest.id)
    if (pending) {
      return pending
    }
    const id = guest.id
    const next = check(guest, browserPageId, kept).finally(() => running.delete(id))
    running.set(id, next)
    return next
  })
  ipcMain.handle(FLEET_PAGE_CHECK_CHANNELS.fingerprint, (_event, worktreePath) =>
    typeof worktreePath === 'string' ? worktreeFingerprint(worktreePath) : null
  )
}
