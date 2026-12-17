import type { FleetAppRoutes } from './app-routes'
import type { FleetAppStatesApi } from './app-states'
import type { FleetTabNetworkApi } from './tab-network'
import type { FleetOtherBrowsersApi } from './other-browsers'
import type { FleetLighthouseApi } from './lighthouse'
import type { FleetPublicLinkApi } from './public-link'
import type { FleetStableHostTarget, StableAddressScheme } from './stable-hosts'

/** IPC for the dev badge in the address bar (LOCAL-255): facts about a local server's process. */
export const FLEET_DEV_SERVER_CHANNELS = {
  info: 'fleet:devServer:info',
  shellIdle: 'fleet:devServer:shellIdle',
  hostIsThisMac: 'fleet:devServer:hostIsThisMac',
  portClash: 'fleet:devServer:portClash',
  guess: 'fleet:devServer:guess',
  lanAddress: 'fleet:devServer:lanAddress',
  proxyRoute: 'fleet:devServer:proxyRoute'
} as const

/**
 * A local reverse proxy (nginx, Caddy) that serves a page's host and port by forwarding to an app
 * server on this Mac. Read from the proxy's config files, which Forca never changes.
 */
export type FleetProxyRoute = {
  /** The loopback port the proxy forwards to, e.g. 3010. */
  port: number
  proxy: 'nginx' | 'caddy'
  /** The config file that holds the rule. */
  file: string
}

/** The command that likely starts a workspace's dev server, read from its project files (LOCAL-261). */
export type FleetDevServerGuess = {
  /** As a person would type it, e.g. `pnpm dev`. */
  command: string
  /** The tool the script runs, e.g. `vite`; null when not known. */
  kind: string | null
  /** The port it will likely listen on; null when not known. */
  port: number | null
  /** The file the guess came from, e.g. `package.json`. */
  file: string
}

/** A terminal printed that its server could not listen because the port is taken (LOCAL-260). */
export type FleetPortClashEvent = {
  worktreeId: string
  ptyId: string
  port: number
  at: number
}

export type FleetDevServerInfo = {
  /** When the process started, in ms since epoch. Null when the OS did not say. */
  startedAt: number | null
  /** The process's full command line, e.g. `node .../vite/bin/vite.js`. */
  commandLine: string | null
  /** The Forca terminal whose shell started this process, or null when none did. */
  ptyId: string | null
  /** The workspace that terminal belongs to. */
  ptyWorktreeId: string | null
  /** True when the process is the job in front in its terminal, so Ctrl+C reaches it. */
  foreground: boolean
  /** The command the terminal's shell ran to start it, e.g. `node /opt/homebrew/bin/pnpm dev`. */
  launchCommand: string | null
  /** The folder that command ran in. */
  launchCwd: string | null
}

export type FleetDevServerApi = {
  /** Null when the process no longer exists or this platform cannot read it. */
  info: (pid: number) => Promise<FleetDevServerInfo | null>
  /** True when the terminal's shell waits at its prompt with no job running. Null when unknown. */
  shellIdle: (ptyId: string) => Promise<boolean | null>
  /** True when a `*.local` name resolves to one of this Mac's own addresses. */
  hostIsThisMac: (host: string) => Promise<boolean>
  /** The workspace behind a `*.forca.localhost` name and its server's port now (LOCAL-258). */
  stableHost: (host: string) => Promise<FleetStableHostTarget | null>
  /**
   * `http://<worktree>.<repo>.forca.localhost:<port>` for a local workspace, or null. With
   * 'https', the same name on the https proxy, trusted only inside Forca (LOCAL-259).
   */
  stableAddress: (worktreeId: string, scheme?: StableAddressScheme) => Promise<string | null>
  /** Called when a terminal's server fails because its port is taken. Returns unsubscribe. */
  onPortClash: (listener: (event: FleetPortClashEvent) => void) => () => void
  /** The dev server command for the project in `folder` (an absolute path), or null. */
  guess: (folder: string) => Promise<FleetDevServerGuess | null>
  /**
   * The app's routes read from its route folders' file names, and the page's own history
   * (LOCAL-269). A null folder reads only the history.
   */
  appRoutes: (folder: string | null, browserPageId: string) => Promise<FleetAppRoutes>
  /** Saved cookies and storage of a local page, by name (LOCAL-270). */
  appStates: FleetAppStatesApi
  /** One tab's network speed, set from its page menu (LOCAL-273). */
  tabNetwork: FleetTabNetworkApi
  /** The app server a local reverse proxy forwards `host:port` to, or null when none does. */
  proxyRoute: (host: string, port: number) => Promise<FleetProxyRoute | null>
  /** This computer's IPv4 address on the local network (Wi-Fi first), or null (LOCAL-281). */
  lanAddress: () => Promise<string | null>
  /** Open the page in another installed browser (LOCAL-283). */
  otherBrowsers: FleetOtherBrowsersApi
  /** Share the server on the internet through a Cloudflare quick tunnel (LOCAL-282). */
  publicLink: FleetPublicLinkApi
  /** Lighthouse in a separate headless Chrome, with the last runs per page (LOCAL-280). */
  lighthouse: FleetLighthouseApi
}
