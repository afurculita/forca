// Forca fork: whether a Focus session is in its focus time now, for Gmail's "inbox waits"
// (fleet/plans/essential-sites.md, step 6, FOR-400). Flips once when the focus time ends, without
// a ticking clock, so the pages using it do not redraw every second.
import { useEffect, useState } from 'react'
import { focusEndsAt } from '../../../../../../shared/fleet/focus/focus-session'
import { useFocus } from '../../../focus/focus-store'

export function useFocusTimeOn(): boolean {
  const session = useFocus((state) => state.session)
  const endsAt = session ? focusEndsAt(session) : 0
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    const left = endsAt - Date.now()
    if (left <= 0) {
      return
    }
    const timer = setTimeout(() => setNow(Date.now()), Math.min(left + 50, 2_147_000_000))
    return () => clearTimeout(timer)
  }, [endsAt])
  return endsAt > now
}
