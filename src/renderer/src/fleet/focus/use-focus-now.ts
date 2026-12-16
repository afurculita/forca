import { useEffect, useState } from 'react'
import { useFocus } from './focus-store'

/** The time now, ticking every second while a session exists (and not at all without one). */
export function useFocusNow(): number {
  const running = useFocus((state) => state.session !== null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) {
      return
    }
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [running])
  return now
}
