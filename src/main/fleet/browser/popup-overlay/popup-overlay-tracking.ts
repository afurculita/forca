import type { BrowserWindow } from 'electron'

const FAST_MS = 200
const SLOW_MS = 2000

// A click or key in the window may switch or move the tab under the card.
const WAKING_INPUT = new Set(['mouseUp', 'keyUp'])

/**
 * Re-measures the tab under a popup card. It measures at once after a click, a key, a resize or
 * a `subscribeWake` signal, then less often while nothing moves (200 ms up to 2 s), and on no
 * timer while the window is hidden or minimized. `measure` resolves true when the tab moved or
 * hid. Returns a stop call.
 */
export function trackPopupOverlayTab(
  window: BrowserWindow,
  measure: () => Promise<boolean>,
  // Another source of "the tab may have changed", e.g. a page shown or hidden.
  subscribeWake?: (wake: () => void) => () => void
): () => void {
  const host = window.webContents
  let delay = FAST_MS
  let timer: ReturnType<typeof setTimeout> | null = null
  let running = false
  let runAgain = false
  let stopped = false

  const clear = (): void => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }
  const schedule = (): void => {
    clear()
    if (stopped || window.isDestroyed() || !window.isVisible() || window.isMinimized()) {
      return
    }
    timer = setTimeout(run, delay)
  }
  const run = (): void => {
    clear()
    if (stopped) {
      return
    }
    if (running) {
      runAgain = true
      return
    }
    running = true
    void measure()
      .catch(() => false)
      .then((changed) => {
        running = false
        delay = changed || runAgain ? FAST_MS : Math.min(SLOW_MS, delay * 2)
        if (runAgain) {
          runAgain = false
          run()
          return
        }
        schedule()
      })
  }
  const wake = (): void => {
    delay = FAST_MS
    run()
  }
  const handleInput = (_event: Electron.Event, input: Electron.InputEvent): void => {
    if (WAKING_INPUT.has(input.type)) {
      wake()
    }
  }

  window.on('resize', wake)
  window.on('show', wake)
  window.on('restore', wake)
  window.on('hide', schedule)
  window.on('minimize', schedule)
  host.on('input-event', handleInput)
  const unsubscribeWake = subscribeWake?.(wake)
  run()

  return () => {
    stopped = true
    clear()
    unsubscribeWake?.()
    if (!window.isDestroyed()) {
      window.off('resize', wake)
      window.off('show', wake)
      window.off('restore', wake)
      window.off('hide', schedule)
      window.off('minimize', schedule)
    }
    if (!host.isDestroyed()) {
      host.off('input-event', handleInput)
    }
  }
}
