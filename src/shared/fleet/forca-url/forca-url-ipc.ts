// Forca fork (FOR-424): forca:// links from other apps and from `orca go` reach the window here
// (fleet/plans/forca-urls.md).

export const FLEET_FORCA_URL_CHANNELS = {
  /** Main to the window: go to this URL. */
  open: 'fleet:forcaUrl:open',
  /** Window to main: the window now listens; hand over the URLs that came before it did. */
  takePending: 'fleet:forcaUrl:takePending'
} as const

/** What `orca go` hears back: false when the text names no place in Forca. */
export type ForcaUrlOpenResult = { ok: true } | { ok: false; reason: 'not-a-place' }

export type FleetForcaUrlApi = {
  onOpen: (listener: (url: string) => void) => () => void
  takePending: () => Promise<string[]>
}

/** Cheap check for the main process's open-url listener, which must not load the URL model. */
export function startsWithForcaScheme(text: string): boolean {
  return text.trim().slice(0, 'forca://'.length).toLowerCase() === 'forca://'
}
