import { useEffect, useRef, useState } from 'react'
import { mergeTimedLines, sameLines, snapshotLines, type ServerLogLine } from './server-log-lines'

// Forca fork (LOCAL-264): reads the server terminal's recent output while its log shows. The
// text comes from the app's own copy of the terminal (`pty.getMainBufferSnapshot`, the same copy
// `orca terminal read` uses), so it works while the terminal is not on screen.

const ROWS = 500
const ACTIVE_EVERY_MS = 1_000
const IDLE_EVERY_MS = 3_000
// Reads further apart than this (window hidden, timers slowed) leave new lines without a time.
const GAP_MS = 6_000

export type ServerLogRead = {
  lines: ServerLogLine[]
  /** When the log started keeping times; null before the first read. */
  since: number | null
  /** True when the terminal could not be read (it closed). */
  unreadable: boolean
}

const EMPTY: ServerLogRead = { lines: [], since: null, unreadable: false }

type Tracked = { ptyId: string; value: ServerLogRead; lastReadAt: number }

/** One read of the terminal, merged into what was read before. Null when nothing changed. */
async function readOnce(ptyId: string, before: Tracked | null): Promise<Tracked | null> {
  const snapshot = await window.api.pty
    .getMainBufferSnapshot(ptyId, { scrollbackRows: ROWS })
    .catch(() => null)
  const previous = before?.ptyId === ptyId ? before : null
  const now = Date.now()
  if (!snapshot) {
    if (previous?.value.unreadable) {
      return null
    }
    const value = {
      lines: previous?.value.lines ?? [],
      since: previous?.value.since ?? null,
      unreadable: true
    }
    return { ptyId, lastReadAt: previous?.lastReadAt ?? 0, value }
  }
  const newAt = previous && now - previous.lastReadAt > GAP_MS ? null : now
  const lines = mergeTimedLines(previous?.value.lines ?? null, snapshotLines(snapshot.data), newAt)
  if (previous && !previous.value.unreadable && sameLines(previous.value.lines, lines)) {
    // Unchanged output keeps the same lines, so the log does not draw again every second.
    return { ...previous, lastReadAt: now }
  }
  return {
    ptyId,
    lastReadAt: now,
    value: { lines, since: previous?.value.since ?? now, unreadable: false }
  }
}

export function useServerLogLines(ptyId: string | null, active: boolean): ServerLogRead {
  const [tracked, setTracked] = useState<Tracked | null>(null)
  // Read between renders, so the next read builds on the latest lines.
  const trackedRef = useRef<Tracked | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!ptyId) {
      return
    }
    let cancelled = false
    const delay = tick === 0 ? 0 : active ? ACTIVE_EVERY_MS : IDLE_EVERY_MS
    const timer = setTimeout(() => {
      void readOnce(ptyId, trackedRef.current).then((next) => {
        if (cancelled) {
          return
        }
        if (next) {
          const changed = next.value !== trackedRef.current?.value
          trackedRef.current = next
          if (changed) {
            setTracked(next)
          }
        }
        // The next read waits for this one, so slow reads never pile up.
        setTick((value) => value + 1)
      })
    }, delay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [ptyId, active, tick])

  return tracked && tracked.ptyId === ptyId ? tracked.value : EMPTY
}
