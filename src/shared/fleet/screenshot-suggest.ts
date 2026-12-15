/** A screenshot macOS just saved, offered to the chat composer as an attachment. */
export type FleetScreenshotEvent = {
  path: string
  /** A small PNG data URL for the suggestion chip. */
  thumbnail: string | null
  at: number
}

export type FleetScreenshotsApi = {
  onScreenshot: (listener: (event: FleetScreenshotEvent) => void) => () => void
}

export const FLEET_SCREENSHOT_CHANNELS = {
  screenshot: 'fleet:screenshots:screenshot'
} as const
