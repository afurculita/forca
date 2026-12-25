import { app } from 'electron'

/**
 * Forca fork: keep every renderer at normal process priority while its window is hidden.
 *
 * Why: on macOS Chromium drops a hidden window's renderer to the lowest background tier
 * (priority 4). The main window's renderer creates every browser tab agents ask for, so when
 * the Mac's CPU is saturated (parallel typechecks, Docker test containers) and Forca sits behind
 * other windows, that renderer gets no CPU at all and every `orca browser tab create` times out
 * after 10 seconds, while the page webviews (still priority 37) keep answering. Seen 2026-12-25:
 * load 112 on 12 cores, main renderer frozen for over 40 minutes.
 *
 * This only stops the priority drop. Hidden pages are still throttled (timers, animations and the
 * Page Visibility API are unchanged), so idle background tabs stay cheap.
 */
export function keepRendererPriorityWhenHidden(): void {
  app.commandLine.appendSwitch('disable-renderer-backgrounding')
}
