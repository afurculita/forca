// Forca fork: the app run from a build that updates on save (fleet/live.sh --build,
// fleet/live-build/builder.mjs). The builder writes `stamp.json` beside the build; main watches it
// and tells the windows, which offer a reload (screen or preload code) or a restart (main code).

/** One id per part of the build; an id changes when that part was rebuilt. */
export type FleetLiveStamp = { main: string; preload: string; renderer: string; builtAt: number }

export type FleetLiveBuildState = {
  /** The newest finished build, or null when the app does not run from a live build. */
  latest: FleetLiveStamp | null
  /** The main build this app process started with. */
  mainLoaded: string | null
}

export type FleetLiveBuildApi = {
  state: () => Promise<FleetLiveBuildState>
  onChange: (listener: (state: FleetLiveBuildState) => void) => () => void
  /** Quits and starts the app again on the newest build (fleet/live.sh restarts it). */
  restart: () => Promise<void>
}

export const FLEET_LIVE_BUILD_CHANNELS = {
  state: 'fleet:liveBuild:state',
  changed: 'fleet:liveBuild:changed',
  restart: 'fleet:liveBuild:restart'
} as const

/** The exit code that asks fleet/live.sh to start the app again at once (not a crash). */
export const FLEET_LIVE_RESTART_EXIT_CODE = 75

export const FLEET_LIVE_STAMP_FILE = 'stamp.json'
