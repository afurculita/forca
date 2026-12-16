// Forca fork: the link types the packaged Forca declares (orca://, and http/https for the link
// window), so the dev app can open them too once it runs as the only Forca
// (fleet/plans/live-build.md, step 2). It is named Forca Dev in the menu bar, Finder and
// notifications; these come after upstream's name patches, so they win. Constant on every
// branch: Info.plist bytes are signed.
export const FLEET_DEV_BUNDLE_NAME = 'Forca Dev'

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
