import { app } from 'electron'
import { loadBrowserHub } from '../browser/hub/browser-hub-loader'
import { setFleetKeybindingsReloader } from './keybindings/fleet-keybindings-port'
import { reloadFleetKeybindings } from './keybindings/fleet-keybindings-reload'
import { configureNodeToolchain } from './node-toolchain/node-toolchain-install'
import { setHiddenVideoReader } from './video/video-hidden-port'
import { readVideoHidden } from './video/video-hidden-reader'
import { startLoadingRelayServerChoice } from './relay-server/relay-server-store'

// Kept here, not imported from link-window: that file reaches the in-app browser, which
// upstream keeps out of main-process startup.
// The scheme may come in capitals (HTTP://); the parsed address is always lower case.
function webUrl(url: string): string | null {
  if (!URL.canParse(url)) {
    return null
  }
  const parsed = new URL(url)
  return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
}

function routeOutsideLink(url: string): void {
  void import('./link/outside-link-route').then((route) => route.routeOutsideLink(url))
}

/**
 * Forca fork entry point, called once from `src/main/index.ts` before `app.whenReady`.
 * Fork features hook in here so upstream files carry a single line.
 */
export function installFleet(): void {
  // The Settings relay server choice, read before sign-in or the relay start (LOCAL-349).
  startLoadingRelayServerChoice()
  // MCP servers started with npx work on a computer with no Node of its own.
  configureNodeToolchain(app.getPath('userData'))
  // `orca keybindings reload` reaches the shortcuts through this, so the runtime never loads Electron.
  setFleetKeybindingsReloader(reloadFleetKeybindings)
  // The ⌥-hover card and playlist summary read videos in hidden windows (fleet/plans/youtube.md).
  setHiddenVideoReader(readVideoHidden)
  // Links that arrive while the app starts wait for it to be ready.
  const pendingLinks: string[] = []
  // Upstream's own listener ignores http(s), so this one claims them.
  app.on('open-url', (event, arrived) => {
    const url = webUrl(arrived)
    if (!url) {
      return
    }
    event.preventDefault()
    if (app.isReady()) {
      routeOutsideLink(url)
    } else {
      pendingLinks.push(url)
    }
  })
  void app.whenReady().then(async () => {
    // Loaded after ready and after the browser hub: these reach the in-app browser, which
    // upstream keeps out of startup (the main-chunk budget guard fails the build otherwise).
    await loadBrowserHub()
    const { installFleetWhenReady } = await import('./install-when-ready')
    installFleetWhenReady()
    for (const url of pendingLinks.splice(0)) {
      routeOutsideLink(url)
    }
  })
}
