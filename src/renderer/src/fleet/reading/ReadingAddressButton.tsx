// Forca fork: the 📖 inside the URL field (fleet/plans/reading-mode.md, steps 1 to 3). It shows only
// on a page with something to read, looks pressed while the page's reading view is open, and has a
// thin moving line under it while the agent shapes the page. Its readable check also opens the view
// by itself on a remembered site.
import { useEffect, useRef } from 'react'
import { BookOpen } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { checkReadable, navigateFromReading, toggleReadingFor } from './reading-actions'
import { useReadingPrefs } from './reading-prefs'
import { withoutHash } from './reading-site-memory'
import { useReading } from './reading-store'
import './reading-shape.css'

/** Check again a little later: some pages build their text after load. */
const CHECK_DELAYS_MS = [500, 2500]

/** Runs the readable check after the page loads and whenever its address changes. */
function useReadableCheck(pageId: string, url: string, loading: boolean, enabled: boolean): void {
  const lastUrl = useRef(withoutHash(url))
  useEffect(() => {
    const next = withoutHash(url)
    if (lastUrl.current === next) {
      return
    }
    lastUrl.current = next
    // A new address is a new page: the old answer and the old article no longer apply. Leaving a
    // page while in its view keeps the site, so the next page opens in the view too.
    useReading.getState().setReadable(pageId, false)
    if (useReading.getState().open[pageId]) {
      navigateFromReading(pageId)
    }
  }, [pageId, url])
  useEffect(() => {
    // Reading mode off in Settings: the page is not asked, so nothing opens by itself either.
    if (!enabled || loading || !/^https?:/i.test(url)) {
      return
    }
    const timers = CHECK_DELAYS_MS.map((delay) =>
      setTimeout(() => {
        if (!useReading.getState().readable[pageId]) {
          void checkReadable(pageId, url)
        }
      }, delay)
    )
    return () => timers.forEach((timer) => clearTimeout(timer))
  }, [pageId, url, loading, enabled])
}

export function ReadingAddressButton({
  browserPageId,
  workspaceId
}: {
  browserPageId: string
  workspaceId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const url = useAppStoreFields(
    ['browserPagesByWorkspace'],
    (state) =>
      (state.browserPagesByWorkspace[workspaceId] ?? []).find((page) => page.id === browserPageId)
        ?.url ?? ''
  )
  const loading = useAppStoreFields(
    ['browserPagesByWorkspace'],
    (state) =>
      (state.browserPagesByWorkspace[workspaceId] ?? []).find((page) => page.id === browserPageId)
        ?.loading === true
  )
  const enabled = useReadingPrefs((s) => s.enabled)
  useReadableCheck(browserPageId, url, loading, enabled)
  const readable = useReading((s) => s.readable[browserPageId] === true)
  const open = useReading((s) => s.open[browserPageId] !== undefined)
  const shaping = useReading((s) => s.shaping[browserPageId] === true)
  if (!enabled || (!readable && !open)) {
    return null
  }
  const label = open
    ? t('fleet.reading.leave', 'Back to the page (⌥R)')
    : t('fleet.reading.open', 'Reading view (⌥R)')
  return (
    <span className="relative inline-flex">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="xs"
            variant="muted-field-icon"
            data-reading-button=""
            aria-label={label}
            aria-pressed={open}
            onClick={() => toggleReadingFor(browserPageId)}
          >
            <BookOpen aria-hidden className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {label}
        </TooltipContent>
      </Tooltip>
      {shaping && open ? <span aria-hidden data-reading-shaping="" /> : null}
    </span>
  )
}
