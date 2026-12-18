// Forca fork: toasts and notification cards sit over the left sidebar, where the space dock is.
// While the dock shows, it tells them how far its top edge is above the window's bottom edge
// (DOCK_CLEARANCE_VAR on the root element), so they stack above it and the dock stays usable.
import { useEffect, type RefObject } from 'react'

export const DOCK_CLEARANCE_VAR = '--forca-space-dock-clearance'

/** How far the dock's top edge sits above the window's bottom edge, in whole pixels. */
export function dockClearance(dockTop: number, windowHeight: number): number {
  return Math.max(0, Math.round(windowHeight - dockTop))
}

export function useDockClearance(dockRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const dock = dockRef.current
    if (!dock) {
      return undefined
    }
    const root = document.documentElement
    const update = (): void => {
      const clearance = dockClearance(dock.getBoundingClientRect().top, window.innerHeight)
      root.style.setProperty(DOCK_CLEARANCE_VAR, `${clearance}px`)
    }
    update()
    // The dock moves when it or the sidebar around it changes size (e.g. the status bar toggles).
    const observer = new ResizeObserver(update)
    observer.observe(dock)
    if (dock.parentElement) {
      observer.observe(dock.parentElement)
    }
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      root.style.removeProperty(DOCK_CLEARANCE_VAR)
    }
  }, [dockRef])
}
