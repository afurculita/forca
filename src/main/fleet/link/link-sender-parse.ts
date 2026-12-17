import type { ComputerListWindowsResult } from '../../../shared/computer/computer-use-runtime-types'

/** Forca fork (fleet/plans/link-routing.md, step 3): reading `lsappinfo` and window lists. */

/** `lsappinfo visibleProcessList`: apps front to back, as `ASN:0x0-0x1:-"Name":`. */
export function parseVisibleApps(output: string): { asn: string; name: string }[] {
  return [...output.matchAll(/(ASN:0x[0-9a-f]+-0x[0-9a-f]+)-"([^"]*)"/gi)].map((found) => ({
    asn: found[1] ?? '',
    // Some names start with an invisible direction mark (WhatsApp does).
    name: (found[2] ?? '').replace(/^[\u200e\u200f]+/, '').trim()
  }))
}

/** `lsappinfo info -only bundleid -only pid <asn>`: the bundle id and process id. */
export function parseAppInfo(output: string): { bundleId: string; pid: number | null } | null {
  const bundleId = /bundleID="([^"]+)"/.exec(output)?.[1]
  if (!bundleId) {
    return null
  }
  const pid = /pid = (\d+)/.exec(output)?.[1]
  return { bundleId, pid: pid ? Number(pid) : null }
}

/** The title of the app's front window that is on screen, if it has one. */
export function senderWindowTitle(result: ComputerListWindowsResult): string | null {
  const shown = result.windows.find(
    (window) => !window.isMinimized && !window.isOffscreen && window.title.trim()
  )
  return shown ? shown.title.trim() : null
}
