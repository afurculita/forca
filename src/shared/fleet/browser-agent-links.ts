/** A URL a terminal printed, sent from main to the renderer for "Links from agents". */
export type FleetPrintedUrlEvent = {
  worktreeId: string
  ptyId: string
  url: string
  at: number
}

export type FleetBrowserApi = {
  onPrintedUrl: (listener: (event: FleetPrintedUrlEvent) => void) => () => void
}

export const FLEET_BROWSER_CHANNELS = {
  printedUrl: 'fleet:browser:printedUrl'
} as const

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1'])

/**
 * Whether a printed or opened URL belongs in "Links from agents". Bare local dev-server
 * addresses are left out: the page already lists running dev servers.
 */
export function isAgentLinkCandidate(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false
  }
  const bareOrigin = parsed.pathname === '/' && !parsed.search && !parsed.hash
  return !(bareOrigin && LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase()))
}
