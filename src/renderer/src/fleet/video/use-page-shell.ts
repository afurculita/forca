// Forca fork: the page's viewport shell, where the video panel and the hover card are drawn
// (fleet/plans/youtube.md, steps 1 and 6), and how far down the page itself starts in it.
import { useEffect, useLayoutEffect, useState } from 'react'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'

export function usePageShell(pageId: string): { shell: HTMLElement | null; top: number } {
  const [shell, setShell] = useState<HTMLElement | null>(null)
  const [top, setTop] = useState(0)
  useEffect(() => {
    const find = (): void => {
      const next = document.querySelector<HTMLElement>(
        `[data-browser-page-viewport-id="${CSS.escape(pageId)}"]`
      )
      setShell((current) => (current === next ? current : next))
    }
    // The shell can mount after this, or be replaced: look at once, then each second while the
    // window shows.
    return installWindowVisibilityInterval({ run: find, intervalMs: 1000 })
  }, [pageId])
  useLayoutEffect(() => {
    const inset = shell?.querySelector<HTMLElement>('[data-browser-page-chrome-inset]')
    if (!inset) {
      return
    }
    const measure = (): void => setTop(inset.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(inset)
    return () => observer.disconnect()
  }, [shell])
  return { shell, top }
}
