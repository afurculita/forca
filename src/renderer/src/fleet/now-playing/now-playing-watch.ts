// Forca fork: keeps useNowPlaying in step with the pages that play (fleet/plans/media-player.md,
// step 1). Main already tells the app when a page starts or stops making sound
// (browserAudiblePageIds); from then on Forca reads that page every second, and paused ones now
// and then, until the page closes or shows no video or audio.
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { e2eConfig } from '@/app-shell/startup/e2e-config'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import {
  findPageHome,
  nextEntry,
  pagesToRead,
  toNowPlayingMedia,
  videosToPause,
  type NowPlayingCommand
} from './now-playing-model'
import { NOW_PLAYING_READ_SCRIPT, nowPlayingCommandScript } from './now-playing-scripts'
import { useNowPlaying } from './now-playing-store'
import { useNowPlayingSettings } from './now-playing-settings'

const TICK_MS = 1000
/** While Forca's window is hidden, read every Nth tick only. */
const HIDDEN_EVERY = 5
const SCRIPT_TIMEOUT_MS = 2000
/** Reads in a row that found nothing before a silent page's entry goes. */
const MISSES_BEFORE_DROP = 2

export function runInPage(pageId: string, script: string, gesture: boolean): Promise<unknown> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return Promise.resolve(null)
  }
  return Promise.race([
    Promise.resolve()
      .then((): Promise<unknown> => webview.executeJavaScript(script, gesture))
      .catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), SCRIPT_TIMEOUT_MS))
  ])
}

const reading = new Set<string>()
const misses = new Map<string, number>()

/** Reads one page and updates its entry. */
export async function readNowPlaying(pageId: string): Promise<void> {
  if (reading.has(pageId)) {
    return
  }
  reading.add(pageId)
  try {
    const media = toNowPlayingMedia(await runInPage(pageId, NOW_PLAYING_READ_SCRIPT, false))
    const app = useAppStore.getState()
    const home = findPageHome(app.browserPagesByWorkspace, pageId)
    const store = useNowPlaying.getState()
    if (!home) {
      misses.delete(pageId)
      store.drop(pageId)
      return
    }
    if (!media) {
      // Why: a page that still makes sound but could not be read (busy, reloading) keeps its card.
      const count = (misses.get(pageId) ?? 0) + 1
      misses.set(pageId, count)
      if (!app.browserAudiblePageIds[pageId] && count >= MISSES_BEFORE_DROP) {
        misses.delete(pageId)
        store.drop(pageId)
      }
      return
    }
    misses.delete(pageId)
    const entry = nextEntry(store.byPage[pageId], pageId, media, home, Date.now())
    store.put(entry)
    // A video that just started pauses the other one (a setting, on by default).
    if (useNowPlayingSettings.getState().pauseOtherVideo) {
      for (const other of videosToPause(entry, useNowPlaying.getState().byPage)) {
        void controlNowPlaying(other, { type: 'pause' })
      }
    }
  } finally {
    reading.delete(pageId)
  }
}

/** Sends a command to a page, then reads it again so the card shows the result at once. */
export async function controlNowPlaying(
  pageId: string,
  command: NowPlayingCommand
): Promise<boolean> {
  // Why: play() and picture-in-picture need a user gesture; Electron lends one to the script.
  const done = (await runInPage(pageId, nowPlayingCommandScript(command), true)) === true
  await readNowPlaying(pageId)
  return done
}

/** The page the mini player shows: read every tick, even while Forca's window is hidden. */
let alwaysRead: string | null = null

export function setNowPlayingAlwaysRead(pageId: string | null): void {
  alwaysRead = pageId
}

/** Starts the watcher; returns a stop function. */
export function startNowPlayingWatch(): () => void {
  let tick = 0
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | null = null
  const readDue = (): void => {
    tick += 1
    if (alwaysRead) {
      void readNowPlaying(alwaysRead)
    }
    if (typeof document !== 'undefined' && document.hidden && tick % HIDDEN_EVERY !== 0) {
      return
    }
    const pages = pagesToRead({
      audible: useAppStore.getState().browserAudiblePageIds,
      entries: useNowPlaying.getState().byPage,
      tick
    }).filter((pageId) => pageId !== alwaysRead)
    for (const pageId of pages) {
      void readNowPlaying(pageId)
    }
  }
  // Why a timer that stops: with no page making sound and none in the list there is nothing to
  // read, so nothing runs. A new sound or a new entry starts it again.
  const hasWork = (): boolean =>
    Object.keys(useAppStore.getState().browserAudiblePageIds).length > 0 ||
    Object.keys(useNowPlaying.getState().byPage).length > 0
  const schedule = (): void => {
    if (stopped || timer !== null || !hasWork()) {
      return
    }
    timer = setTimeout(() => {
      timer = null
      readDue()
      schedule()
    }, TICK_MS)
  }
  schedule()
  const stopEntries = useNowPlaying.subscribe(schedule)
  // A page that starts making sound shows at once, not on the next tick.
  let audibleBefore = useAppStore.getState().browserAudiblePageIds
  const stopAudible = subscribeAppStoreKeys(['browserAudiblePageIds'], () => {
    const audible = useAppStore.getState().browserAudiblePageIds
    if (audible === audibleBefore) {
      return
    }
    const before = audibleBefore
    audibleBefore = audible
    for (const pageId of Object.keys(audible)) {
      if (!before[pageId]) {
        void readNowPlaying(pageId)
      }
    }
    // A page that went quiet was probably paused: read it once to show that.
    for (const pageId of Object.keys(before)) {
      if (!audible[pageId]) {
        void readNowPlaying(pageId)
      }
    }
    schedule()
  })
  // Closed pages leave the list without waiting for a read.
  const stopPages = subscribeAppStoreKeys(['browserPagesByWorkspace'], () => {
    const pages = useAppStore.getState().browserPagesByWorkspace
    const store = useNowPlaying.getState()
    for (const pageId of Object.keys(store.byPage)) {
      if (!findPageHome(pages, pageId)) {
        store.drop(pageId)
      }
    }
  })
  return () => {
    stopped = true
    if (timer !== null) {
      clearTimeout(timer)
    }
    stopEntries()
    stopAudible()
    stopPages()
  }
}

// Why: e2e tests send commands the way the rail and the mini player will.
if ((import.meta.env.DEV || e2eConfig.exposeStore) && typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__forcaNowPlayingControl = controlNowPlaying
}
