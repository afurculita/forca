import React from 'react'
import { Clock } from 'lucide-react'
import { useNow } from '@/lib/window-activity/use-now'
import { useKeepLoaded } from '../keep-loaded/keep-loaded-store'
import { LEFT_OPEN_AFTER_MS, leftOpenAge } from './left-open'

/** On a sidebar tab row: "5h" with a clock once you have not looked at the tab for 4 hours. */
export function LeftOpenMark({
  lastSeen,
  pageId
}: {
  /** `lastFocusedAt`, else when the tab was made: see `tabLastSeen`. */
  lastSeen: number
  /** The page's id, for browser tabs: a page kept loaded is never "left open". */
  pageId: string | null
}): React.JSX.Element | null {
  const now = useNow(60_000)
  const kept = useKeepLoaded((state) => (pageId ? state.kept[pageId] === true : false))
  if (kept || now - lastSeen < LEFT_OPEN_AFTER_MS) {
    return null
  }
  const age = leftOpenAge(lastSeen, now)
  return (
    <span
      data-forca-left-open-mark
      title={`Left open: not looked at for ${age}`}
      className="flex shrink-0 items-center gap-1 text-[10.5px] tabular-nums text-muted-foreground/60"
    >
      <Clock aria-hidden className="size-2.5" />
      {age}
    </span>
  )
}
