// Forca fork: builds the Hacker News page script (fleet/plans/hacker-news.md) from its self-contained
// parts. Each run carries a token, and "run again" always means the newest run: pages that finish
// loading after a newer run (or the undo) took over redraw with the newest choice, never an old one.
import { hackerNewsInGuest } from './hn-guest-core'
import { hnMap, hnSearch } from './hn-guest-big'
import { hnHover } from './hn-guest-hover'
import { hnKeys } from './hn-guest-keys'
import { hnLists, hnLoadAll, hnReply } from './hn-guest-more'
import { readHackerNewsThread } from './hn-guest-read'
import { hnFoldTools, hnMarks } from './hn-guest-tools'
import type { HnOptions } from './hn-guest-types'

/** In toolbar order: what a part adds to the toolbar shows in the order the parts run. */
const PARTS = [hnMarks, hnFoldTools, hnLoadAll, hnSearch, hnLists, hnKeys, hnHover, hnMap, hnReply]

const PARTS_SOURCE = `[${PARTS.map((part) => part.toString()).join(',\n')}]`

export function hackerNewsScript(options: HnOptions): string {
  return `(function () {
var token = {}; window.__forcaHnRun = token
var parts = ${PARTS_SOURCE}
var read = ${readHackerNewsThread.toString()}
var core = ${hackerNewsInGuest.toString()}
var latest = function () { return window.__forcaHnLatest ? window.__forcaHnLatest() : 0 }
var run = function () {
  if (window.__forcaHnRun !== token) { return 0 }
  try { return core(document, ${JSON.stringify(options)}, parts, latest, read) } catch (error) { return 0 }
}
window.__forcaHnLatest = run
return run()
})()`
}

/** The message a page part sends Forca, or null when the console line is not one. */
export function readHnMessage(line: string): { type: string; url: string } | null {
  if (!line.startsWith('forca-hn:')) {
    return null
  }
  try {
    const value: unknown = JSON.parse(line.slice('forca-hn:'.length))
    if (typeof value !== 'object' || value === null) {
      return null
    }
    const record: Record<string, unknown> = { ...value }
    const url = typeof record.url === 'string' ? record.url : ''
    return typeof record.type === 'string' && /^https?:\/\//i.test(url)
      ? { type: record.type, url }
      : null
  } catch {
    return null
  }
}
