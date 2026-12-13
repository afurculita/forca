import { app, ipcMain } from 'electron'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  CUSTOM_APP_ICON_ID,
  CUSTOM_APP_ICON_MAX_BYTES
} from '../../../shared/app-lifecycle/identity/app-icon'
import {
  FORCA_ICON_CHANNELS,
  normalizeForcaIconDesign,
  type ForcaIconApplyResult,
  type ForcaIconDesign
} from '../../../shared/fleet/forca-icon'
import { applyAppIcon } from '../../window/desktop-integration/app-icon'
import { importCustomAppIcon } from '../../window/desktop-integration/custom-app-icon'

function designPath(): string {
  return join(app.getPath('userData'), 'fleet-icon.json')
}

async function readDesign(): Promise<ForcaIconDesign> {
  try {
    return normalizeForcaIconDesign(JSON.parse(await readFile(designPath(), 'utf8')))
  } catch {
    return normalizeForcaIconDesign(null)
  }
}

async function applyDesign(design: unknown, png: unknown): Promise<ForcaIconApplyResult> {
  if (
    !(png instanceof Uint8Array) ||
    png.byteLength === 0 ||
    png.byteLength > CUSTOM_APP_ICON_MAX_BYTES
  ) {
    return { ok: false, message: 'The icon image was empty or too large.' }
  }
  // The renderer draws the icon; upstream's import validates, normalizes and stores it as the custom icon.
  const staging = join(tmpdir(), `forca-icon-${process.pid}-${Date.now()}.png`)
  try {
    await writeFile(staging, png)
    const imported = await importCustomAppIcon(staging)
    if (!imported.ok) {
      return { ok: false, message: `Could not save the icon (${imported.code}).` }
    }
  } finally {
    await rm(staging, { force: true }).catch(() => {})
  }
  await writeFile(designPath(), JSON.stringify(normalizeForcaIconDesign(design), null, 2))
  // A settings change only re-applies when the id changes, so a redesign while already custom applies here.
  applyAppIcon(CUSTOM_APP_ICON_ID)
  return { ok: true }
}

export function registerForcaIconIpc(): void {
  ipcMain.handle(FORCA_ICON_CHANNELS.getDesign, () => readDesign())
  ipcMain.handle(FORCA_ICON_CHANNELS.apply, (_event, design: unknown, png: unknown) =>
    applyDesign(design, png)
  )
}
