import type { WebContents } from 'electron'
import { PAGE_FREEZE_AFTER_MS } from '../../../shared/fleet/browser-page-freeze'
import { pages } from '../../browser/guest-lifecycle/browser-page-memory-state'

// Forca fork (no electron value import: the debugger lease that calls in also runs in plain Node):
// pause a page that has been out of sight a while, so it uses no CPU, and wake it the
// moment it shows or anything needs it. Electron keeps every webview "visible" to Chromium
// (electron#44520), so Chromium's own freezing never happens; a paused debugger does the same job:
// nothing on the page runs, its timers and messages wait, and it carries on where it was.
//
// Wakes on: shown again, Memory Saver about to free it (its unload handlers must run), any debugger
// lease (an agent, a screencast), DevTools opening, and the calls below that would otherwise wait.

type Watched = {
  pageId: string
  hidden: boolean
  timer: ReturnType<typeof setTimeout> | null
  paused: boolean
  unwrap: (() => void) | null
}

const watched = new WeakMap<WebContents, Watched>()
const guestsByPage = new Map<string, WebContents>()
let keptLoaded = new Set<string>()

/** Calls that run in or wait on the page: each wakes it first. A paused page cannot reload. */
const WAKING_METHODS = [
  'reload',
  'reloadIgnoringCache',
  'executeJavaScript',
  'executeJavaScriptInIsolatedWorld',
  'sendInputEvent',
  'capturePage',
  'insertText',
  'findInPage',
  'printToPDF',
  'print'
] as const

function freezeAfterMs(): number {
  // E2E sets this on the main process to see a pause without waiting five minutes.
  const override = Number(process.env.FORCA_PAGE_FREEZE_AFTER_MS)
  return Number.isFinite(override) && override > 0 ? override : PAGE_FREEZE_AFTER_MS
}

function watch(guest: WebContents, pageId: string): Watched {
  const existing = watched.get(guest)
  if (existing) {
    existing.pageId = pageId
    guestsByPage.set(pageId, guest)
    return existing
  }
  const entry: Watched = { pageId, hidden: false, timer: null, paused: false, unwrap: null }
  watched.set(guest, entry)
  guestsByPage.set(pageId, guest)
  guest.on('devtools-opened', () => thawFleetPausedGuest(guest))
  guest.once('destroyed', () => {
    cancel(entry)
    if (guestsByPage.get(entry.pageId) === guest) {
      guestsByPage.delete(entry.pageId)
    }
  })
  return entry
}

function cancel(entry: Watched): void {
  if (entry.timer) {
    clearTimeout(entry.timer)
    entry.timer = null
  }
}

function schedule(guest: WebContents, entry: Watched): void {
  if (entry.timer || entry.paused || !entry.hidden || keptLoaded.has(entry.pageId)) {
    return
  }
  entry.timer = setTimeout(() => {
    entry.timer = null
    void freeze(guest, entry)
  }, freezeAfterMs())
  entry.timer.unref?.()
}

/** Not now: it plays sound, someone inspects or drives it, or it is still loading. */
function mustStayAwake(guest: WebContents, entry: Watched): boolean {
  return (
    keptLoaded.has(entry.pageId) ||
    guest.isCurrentlyAudible() ||
    guest.isDevToolsOpened() ||
    guest.debugger.isAttached() ||
    guest.isLoading() ||
    pages.get(entry.pageId)?.claim.held === true
  )
}

async function freeze(guest: WebContents, entry: Watched): Promise<void> {
  if (guest.isDestroyed() || entry.paused || !entry.hidden) {
    return
  }
  if (mustStayAwake(guest, entry)) {
    // Check again later; the sound may stop or the agent let go.
    schedule(guest, entry)
    return
  }
  const dbg = guest.debugger
  try {
    dbg.attach('1.3')
  } catch {
    return
  }
  entry.paused = true
  const onDetach = (): void => markAwake(guest, entry)
  dbg.once('detach', onDetach)
  const unwrapMethods = wrapWakingMethods(guest)
  entry.unwrap = () => {
    dbg.removeListener('detach', onDetach)
    unwrapMethods()
  }
  try {
    await dbg.sendCommand('Debugger.enable')
    await dbg.sendCommand('Debugger.pause')
  } catch {
    thawFleetPausedGuest(guest)
  }
}

function wrapWakingMethods(guest: WebContents): () => void {
  const target = guest as unknown as Record<string, unknown>
  for (const name of WAKING_METHODS) {
    target[name] = (...args: unknown[]): unknown => {
      thawFleetPausedGuest(guest)
      const original = target[name]
      return typeof original === 'function' ? Reflect.apply(original, guest, args) : undefined
    }
  }
  return () => {
    for (const name of WAKING_METHODS) {
      delete target[name]
    }
  }
}

function markAwake(guest: WebContents, entry: Watched): void {
  if (!entry.paused) {
    return
  }
  entry.paused = false
  const unwrap = entry.unwrap
  entry.unwrap = null
  unwrap?.()
  // Still out of sight: pause again later, once whatever woke it is done.
  if (!guest.isDestroyed()) {
    schedule(guest, entry)
  }
}

/** True while Forca holds the page paused; that debugger attach must not count as a user's. */
export function isFleetPausedGuest(guest: WebContents): boolean {
  return watched.get(guest)?.paused === true
}

/** Wakes a paused page now. Detaching the debugger resumes it where it stopped. */
export function thawFleetPausedGuest(guest: WebContents): void {
  const entry = watched.get(guest)
  if (!entry?.paused) {
    return
  }
  markAwake(guest, entry)
  if (!guest.isDestroyed() && guest.debugger.isAttached()) {
    try {
      guest.debugger.detach()
    } catch {
      // The guest is going away; nothing to resume.
    }
  }
}

/** Seam in the guest visibility report: hidden starts the clock, shown wakes the page. */
const visibilityListeners = new Set<() => void>()

/** Calls `listener` each time the renderer reports a page shown or hidden. Returns an unsubscribe. */
export function onFleetGuestVisibilityReport(listener: () => void): () => void {
  visibilityListeners.add(listener)
  return () => visibilityListeners.delete(listener)
}

export function noteFleetGuestVisibility(
  guest: WebContents,
  pageId: string,
  visible: boolean | null
): void {
  for (const listener of visibilityListeners) {
    listener()
  }
  const entry = watch(guest, pageId)
  entry.hidden = visible === false
  if (entry.hidden) {
    schedule(guest, entry)
    return
  }
  cancel(entry)
  thawFleetPausedGuest(guest)
}

export function setFleetKeptLoadedPages(pageIds: readonly string[]): void {
  const previous = keptLoaded
  keptLoaded = new Set(pageIds)
  for (const pageId of keptLoaded) {
    const guest = guestsByPage.get(pageId)
    const entry = guest ? watched.get(guest) : undefined
    if (guest && entry) {
      cancel(entry)
      thawFleetPausedGuest(guest)
    }
  }
  for (const pageId of previous) {
    const guest = guestsByPage.get(pageId)
    const entry = guest ? watched.get(guest) : undefined
    if (guest && entry && !keptLoaded.has(pageId)) {
      schedule(guest, entry)
    }
  }
}
