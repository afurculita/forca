// Forca fork: opens the mini player by itself when something that plays leaves the screen, and
// closes it when that page is back (fleet/plans/media-player.md, decided 2026-12-19). The rules
// live in mini-player-auto-model.ts; this file feeds them Forca's own signals: which browser
// pages show (browserGuestActivity) and whether the window has focus, as main reports it.
import {
  browserGuestActivity,
  onBrowserGuestActivity
} from '@/components/browser-pane/host-guest/browser-guest-activity'
import { onWindowActiveChange, readWindowActive } from '@/lib/window-activity/use-window-active'
import { closeMiniPlayer, openMiniPlayer, useMiniPlayer } from './mini-player-actions'
import { miniAutoStep, type MiniAutoStep } from './mini-player-auto-model'
import { useNowPlayingSettings } from './now-playing-settings'
import { useNowPlaying } from './now-playing-store'

/** Why wait: flicking through tabs should not flash the mini player. */
const OPEN_DELAY_MS = 500

let seen = new Set<string>()
/** The page the mini player opened for by itself, so only that one closes by itself. */
let autoFor: string | null = null
let pending: { pageId: string; timer: ReturnType<typeof setTimeout> } | null = null

function onScreen(pageId: string): boolean {
  // Why `!== false`: until main first answers, count the window as focused, so nothing opens early.
  return (
    browserGuestActivity.get(pageId)?.visible === true &&
    readWindowActive() !== false &&
    document.visibilityState === 'visible'
  )
}

function decide(): MiniAutoStep {
  const playing = Object.values(useNowPlaying.getState().byPage)
    .filter((entry) => !entry.paused && !entry.ended)
    .toSorted((a, b) => b.startedAt - a.startedAt)
    .map((entry) => entry.pageId)
  const target = useMiniPlayer.getState().target
  const step = miniAutoStep({
    playing,
    onScreen,
    seen,
    target: target ? { pageId: target.pageId, auto: target.pageId === autoFor } : null
  })
  seen = step.seen
  return step
}

function cancelPending(): void {
  if (pending) {
    clearTimeout(pending.timer)
    pending = null
  }
}

function openLater(pageId: string): void {
  if (pending?.pageId === pageId) {
    return
  }
  cancelPending()
  pending = {
    pageId,
    timer: setTimeout(() => {
      pending = null
      if (decide().open === pageId && openMiniPlayer(pageId)) {
        autoFor = pageId
        seen.delete(pageId)
      }
    }, OPEN_DELAY_MS)
  }
}

function check(): void {
  if (!useNowPlayingSettings.getState().openWhenLeaving) {
    seen = new Set()
    cancelPending()
    return
  }
  const step = decide()
  if (step.close) {
    autoFor = null
    closeMiniPlayer()
  }
  if (step.open) {
    openLater(step.open)
  } else {
    cancelPending()
  }
}

/** Starts watching; the returned function stops it. */
export function startMiniPlayerAuto(): () => void {
  const offTarget = useMiniPlayer.subscribe((state, previous) => {
    if (state.target?.pageId !== autoFor) {
      autoFor = null
    }
    if (state.target !== previous.target) {
      check()
    }
  })
  const offPlaying = useNowPlaying.subscribe(check)
  const offSettings = useNowPlayingSettings.subscribe(check)
  const offGuests = onBrowserGuestActivity(check)
  const offWindow = onWindowActiveChange(check)
  document.addEventListener('visibilitychange', check)
  check()
  return () => {
    offTarget()
    offPlaying()
    offSettings()
    offGuests()
    offWindow()
    document.removeEventListener('visibilitychange', check)
    cancelPending()
  }
}
