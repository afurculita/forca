import type { BrowserViewportPresetId } from '../browser/workspaces/browser-workspace-types'
import type { TabGroupLayoutNode } from '../workspace-layout/tab-groups/tab-types'

// Forca fork (LOCAL-278): one local page at several screen widths side by side. Each width is a
// browser tab of its own, in a split to the right, on Orca's viewport presets and the source
// tab's session (same cookies). Main keeps their scrolling in step and reloads them together.

export const FLEET_SCREEN_SIZES_CHANNELS = {
  /** Renderer → main: these pages scroll together and reload together. */
  link: 'fleet:screenSizes:link',
  unlink: 'fleet:screenSizes:unlink',
  reload: 'fleet:screenSizes:reload'
} as const

/** The widths a "Screen sizes" view opens, narrowest first. */
export const SCREEN_SIZE_PRESETS = [
  'mobile-m',
  'tablet',
  'laptop-l'
] as const satisfies readonly BrowserViewportPresetId[]

export type FleetScreenSizesApi = {
  link: (browserPageIds: string[]) => Promise<void>
  unlink: (browserPageIds: string[]) => Promise<void>
  reload: (browserPageIds: string[]) => Promise<void>
}

/** A page script's scroll report, as a debug console line. */
export const SCROLL_MARK = '__forca_screen_sizes_scroll__'

/**
 * Isolated-world script: reports the page's scroll as a share of how far it can scroll, at most
 * once a frame. `window.__forcaScreenSizesQuietUntil` stops a page that main just scrolled from
 * echoing it back.
 */
export const SCROLL_WATCH_SCRIPT = `(() => {
  if (window.__forcaScreenSizesWatch) return
  window.__forcaScreenSizesWatch = true
  let queued = false
  addEventListener('scroll', () => {
    if (queued || Date.now() < (window.__forcaScreenSizesQuietUntil || 0)) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      const root = document.scrollingElement || document.documentElement
      const max = root.scrollHeight - innerHeight
      console.debug('${SCROLL_MARK}' + (max > 0 ? scrollY / max : 0))
    })
  }, { passive: true })
})()`

/** The share (0 to 1) in a scroll report, or null when the line is not one. */
export function parseScrollReport(message: string): number | null {
  if (!message.startsWith(SCROLL_MARK)) {
    return null
  }
  const share = Number(message.slice(SCROLL_MARK.length))
  return Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : null
}

/** Isolated-world script that scrolls a page to `share` of its height, quietly. */
export function scrollToShareScript(share: number): string {
  return `(() => {
  window.__forcaScreenSizesQuietUntil = Date.now() + 200
  const root = document.scrollingElement || document.documentElement
  scrollTo({ top: ${share} * Math.max(0, root.scrollHeight - innerHeight), behavior: 'instant' })
})()`
}

/** The path (`first`/`second` steps) to group `groupId`'s leaf, or null. */
export function leafPath(node: TabGroupLayoutNode, groupId: string): string[] | null {
  if (node.type === 'leaf') {
    return node.groupId === groupId ? [] : null
  }
  for (const side of ['first', 'second'] as const) {
    const rest = leafPath(node[side], groupId)
    if (rest) {
      return [side, ...rest]
    }
  }
  return null
}

/**
 * Each split to the right of the source wraps its leaf, so after `count` splits the source sits
 * `count` steps of `first` below the outermost one. Gives every pane the same width.
 */
export function evenSplitRatios(
  path: string[],
  count: number
): { nodePath: string; ratio: number }[] {
  if (path.length < count || path.slice(path.length - count).some((step) => step !== 'first')) {
    return []
  }
  const outer = path.slice(0, path.length - count)
  const panes = count + 1
  return Array.from({ length: count }, (_, depth) => ({
    nodePath: [...outer, ...Array<string>(depth).fill('first')].join('.'),
    ratio: (panes - 1 - depth) / (panes - depth)
  }))
}
