// Forca fork (LOCAL-283): open the page in another browser installed on this Mac, to check it
// there. Main finds the browsers by their app bundles and opens one with `open -a`.

export const FLEET_OTHER_BROWSERS_CHANNELS = {
  list: 'fleet:otherBrowsers:list',
  open: 'fleet:otherBrowsers:open'
} as const

export type FleetOtherBrowser = {
  /** Stable id the renderer sends back, e.g. `safari`. Main maps it to the app's path. */
  id: string
  /** The name shown in the menu, e.g. `Safari`. */
  label: string
}

export type FleetOtherBrowsersApi = {
  /** Browsers installed on this computer. Empty where Forca cannot list them (not macOS). */
  list: () => Promise<FleetOtherBrowser[]>
  /** Opens `url` in browser `browserId`. False when the browser or the address is not usable. */
  open: (browserId: string, url: string) => Promise<boolean>
}

type MacBrowser = FleetOtherBrowser & { bundle: string }

/** Known macOS browsers, in menu order. Each is listed only when its app bundle exists. */
export const MAC_BROWSERS: readonly MacBrowser[] = [
  { id: 'safari', label: 'Safari', bundle: 'Safari.app' },
  {
    id: 'safari-preview',
    label: 'Safari Technology Preview',
    bundle: 'Safari Technology Preview.app'
  },
  { id: 'firefox', label: 'Firefox', bundle: 'Firefox.app' },
  {
    id: 'firefox-dev',
    label: 'Firefox Developer Edition',
    bundle: 'Firefox Developer Edition.app'
  },
  { id: 'firefox-nightly', label: 'Firefox Nightly', bundle: 'Firefox Nightly.app' },
  { id: 'chrome', label: 'Google Chrome', bundle: 'Google Chrome.app' },
  { id: 'chrome-canary', label: 'Chrome Canary', bundle: 'Google Chrome Canary.app' },
  { id: 'chromium', label: 'Chromium', bundle: 'Chromium.app' },
  { id: 'arc', label: 'Arc', bundle: 'Arc.app' },
  { id: 'edge', label: 'Microsoft Edge', bundle: 'Microsoft Edge.app' },
  { id: 'brave', label: 'Brave', bundle: 'Brave Browser.app' },
  { id: 'opera', label: 'Opera', bundle: 'Opera.app' },
  { id: 'vivaldi', label: 'Vivaldi', bundle: 'Vivaldi.app' },
  { id: 'zen', label: 'Zen', bundle: 'Zen.app' },
  { id: 'orion', label: 'Orion', bundle: 'Orion.app' }
]

/** The web address to hand another browser, or null when it is not plain http(s). */
export function openableUrl(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
}

/**
 * Arguments for macOS `open` that show `url` in the app at `appPath`. Null for an address that
 * is not http(s): `open` would hand a file path or another scheme to a different app.
 */
export function openInAppArgs(appPath: string, url: string): string[] | null {
  const href = openableUrl(url)
  return href ? ['-a', appPath, href] : null
}
