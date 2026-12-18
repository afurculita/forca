import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { pillRoomFor, type PillRoom } from './pill-fold'

/**
 * Forca fork (fleet/plans/dev-pill.md, step 5): how much room the address field around the pill
 * has. The field's width comes from the toolbar, not from the pill, so folding cannot loop. It is
 * measured before the first paint and on each resize, before that frame paints: no jump.
 */
export function usePillRoom(anchor: React.RefObject<HTMLElement | null>): PillRoom {
  const [room, setRoom] = useState<PillRoom>('full')
  useLayoutEffect(() => {
    const field = anchor.current?.closest('form')
    if (!field) {
      return
    }
    setRoom(pillRoomFor(field.getBoundingClientRect().width))
    const observer = new ResizeObserver(([entry]) => {
      const next = pillRoomFor(entry.borderBoxSize[0]?.inlineSize ?? entry.contentRect.width)
      flushSync(() => setRoom(next))
    })
    observer.observe(field)
    return () => observer.disconnect()
  }, [anchor])
  return room
}
