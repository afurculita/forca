import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fleetDockOpenHash, applyFleetDockOpen } from './fleet-dev-bundle-dock-open.mjs'

// Forca fork: the link types the packaged Forca declares (orca://, and http/https for the link
// window), so the dev app can open them too once it runs as the only Forca
// (fleet/plans/live-build.md, step 2). It is named Forca in the menu bar, Finder and
// notifications; these come after upstream's name patches, so they win. Constant on every
// branch: Info.plist bytes are signed.
export const FLEET_DEV_BUNDLE_NAME = 'Forca'

export function getFleetDevBundlePlistPatches() {
  return [
    { key: 'CFBundleName', value: FLEET_DEV_BUNDLE_NAME },
    { key: 'CFBundleDisplayName', value: FLEET_DEV_BUNDLE_NAME },
    {
      key: 'CFBundleURLTypes',
      json: [
        { CFBundleTypeRole: 'Editor', CFBundleURLName: 'Forca', CFBundleURLSchemes: ['orca'] },
        {
          CFBundleTypeRole: 'Viewer',
          CFBundleURLName: 'Web',
          CFBundleURLSchemes: ['http', 'https']
        }
      ]
    }
  ]
}

/** The plutil arguments for one patch: a string value, or a JSON one. */
export function plutilReplaceArgs(key, patch) {
  return patch.json === undefined
    ? ['-replace', key, '-string', patch.value]
    : ['-replace', key, '-json', JSON.stringify(patch.json)]
}

// Forca fork: the dev bundle is a copy of Electron.app, so it carries Electron's icon. A running
// app swaps the Dock icon itself, but a Dock tile kept for the app shows the file's icon while the
// app is closed. Writing the Forca icon over electron.icns keeps Info.plist unchanged.
const FLEET_DEV_BUNDLE_ICON = path.join('resources', 'build', 'icon.icns')

/** A short hash of the Forca icon, so a changed icon rebuilds the dev bundle. Null when missing. */
function fleetDevBundleIconHash(repoRoot) {
  const iconPath = path.join(repoRoot, FLEET_DEV_BUNDLE_ICON)
  if (!existsSync(iconPath)) {
    return null
  }
  return createHash('sha1').update(readFileSync(iconPath)).digest('hex').slice(0, 12)
}

/** Puts the Forca icon into the dev app bundle. Call before signing. */
function applyFleetDevBundleIcon(repoRoot, appPath) {
  const iconPath = path.join(repoRoot, FLEET_DEV_BUNDLE_ICON)
  if (existsSync(iconPath)) {
    copyFileSync(iconPath, path.join(appPath, 'Contents', 'Resources', 'electron.icns'))
  }
}

/** Sets one Info.plist value (see plutilReplaceArgs). */
export function setPlistValue(plistPath, key, patch) {
  execFileSync('/usr/bin/plutil', [...plutilReplaceArgs(key, patch), plistPath])
}

/** Goes into the dev bundle's reuse marker, so a changed icon or Dock starter rebuilds it. */
export function fleetDevBundleExtrasKey(repoRoot) {
  return { icon: fleetDevBundleIconHash(repoRoot), dockOpen: fleetDockOpenHash(repoRoot) }
}

/** The Forca icon and the Dock starter app (fleet-dev-bundle-dock-open.mjs). Call before signing. */
export function applyFleetDevBundleExtras(repoRoot, appPath) {
  applyFleetDevBundleIcon(repoRoot, appPath)
  applyFleetDockOpen(repoRoot, appPath)
}
