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

export function useServerLogLines(ptyId: string | null, active: boolean): ServerLogRead {
  const [read, setRead] = useState<{ ptyId: string; value: ServerLogRead } | null>(null)
  // A ref, so switching tabs changes how often it reads without starting the times over.
  const activeRef = useRef(active)
  useEffect(() => {
    activeRef.current = active
  }, [active])

  useEffect(() => {
    if (!ptyId) {
      return
    }
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let previous: ServerLogLine[] | null = null
    let since: number | null = null
    let lastReadAt = 0
    let unreadable = false
    const poll = async (): Promise<void> => {
      const snapshot = await window.api.pty
        .getMainBufferSnapshot(ptyId, { scrollbackRows: ROWS })
        .catch(() => null)
      if (cancelled) {
        return
      }
      const now = Date.now()
      if (snapshot) {
        const newAt = previous !== null && now - lastReadAt > GAP_MS ? null : now
        const merged = mergeTimedLines(previous, snapshotLines(snapshot.data), newAt)
        lastReadAt = now
        // Unchanged output keeps the same state, so the log does not draw again every second.
        if (previous === null || since === null || unreadable || !sameLines(previous, merged)) {
          previous = merged
          since ??= now
          unreadable = false
          setRead({ ptyId, value: { lines: merged, since, unreadable } })
        }
      } else if (!unreadable) {
        unreadable = true
        setRead({ ptyId, value: { lines: previous ?? [], since, unreadable } })
      }
      timer = setTimeout(() => void poll(), activeRef.current ? ACTIVE_EVERY_MS : IDLE_EVERY_MS)
    }
    void poll()
    return () => {
      cancelled = true
      if (timer) {
        clearTimeout(timer)
      }
    }
  }, [ptyId])

  return read && read.ptyId === ptyId ? read.value : EMPTY
}
