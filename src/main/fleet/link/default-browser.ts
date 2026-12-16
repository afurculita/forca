import { app, dialog, type MenuItemConstructorOptions } from 'electron'
import { isBackgroundLaunch } from '../../window/activation/foreground-activation-policy'
import { isFleetLiveOnly } from '../live-build/live-only'
import { readLinkStore, updateLinkStore } from './link-store'
import { isForcaDefaultBrowser, rememberCurrentDefaultBrowser } from './system-browser'

const FLEET_VERSION_MARK = '-fleet.'

/**
 * Only a packaged fork build may claim http(s); a dev build must never take over the browser
 * setting. The one exception is the live build once it is the only Forca (FORCA_LIVE_ONLY=1, set
 * by fleet/live-cutover.sh; fleet/plans/live-build.md, step 2).
 */
function canBecomeDefaultBrowser(): boolean {
  if (process.platform !== 'darwin') {
    return false
  }
  if (isFleetLiveOnly()) {
    return true
  }
  return app.isPackaged && app.getVersion().includes(FLEET_VERSION_MARK)
}

export async function makeForcaDefaultBrowser(): Promise<void> {
  if (!canBecomeDefaultBrowser()) {
    await dialog.showMessageBox({
      type: 'info',
      message: 'Only an installed Forca build can be the default browser.',
      detail: 'Build and install it with fleet/build.sh and fleet/install.sh mac.'
    })
    return
  }
  if (isForcaDefaultBrowser()) {
    await dialog.showMessageBox({ type: 'info', message: 'Forca is already your default browser.' })
    return
  }
  await rememberCurrentDefaultBrowser()
  // macOS asks the person to confirm the change.
  app.setAsDefaultProtocolClient('http')
  app.setAsDefaultProtocolClient('https')
}

/** Ask once, on the first launch of a fork build that is not yet the default browser. */
export async function askOnceToBecomeDefaultBrowser(): Promise<void> {
  if (!canBecomeDefaultBrowser() || isBackgroundLaunch()) {
    return
  }
  await rememberCurrentDefaultBrowser()
  if ((await readLinkStore()).askedDefaultBrowser || isForcaDefaultBrowser()) {
    return
  }
  await updateLinkStore({ askedDefaultBrowser: true })
  const { response } = await dialog.showMessageBox({
    type: 'question',
    message: 'Use Forca as your default browser?',
    detail:
      'Links you click in other apps open in a small Forca window. Send the page to a workspace with ⌘O, or close the window to drop it. You can change this later from the Forca menu.',
    buttons: ['Use Forca', 'Not Now'],
    defaultId: 0,
    cancelId: 1
  })
  if (response === 0) {
    await makeForcaDefaultBrowser()
  }
}

export function fleetAppMenuItems(): MenuItemConstructorOptions[] {
  if (process.platform !== 'darwin') {
    return []
  }
  return [
    { label: 'Make Forca Your Default Browser…', click: () => void makeForcaDefaultBrowser() }
  ]
}
