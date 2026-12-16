import { useCallback, useEffect, useRef } from 'react'

/**
 * Forca fork (LOCAL-261): `open` that does nothing once the New Tab page is gone. The start row
 * itself goes away as soon as the scan lists the new server, so the page, not the row, decides
 * whether the tab still waits for it.
 */
export function useOpenWhileShown(open: (url: string) => void): (url: string) => void {
  const shown = useRef(true)
  useEffect(() => {
    shown.current = true
    return () => {
      shown.current = false
    }
  }, [])
  return useCallback(
    (url: string) => {
      if (shown.current) {
        open(url)
      }
    },
    [open]
  )
}
