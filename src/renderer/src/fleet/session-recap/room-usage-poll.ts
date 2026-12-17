// Forca fork: one shared reading of this computer's process usage for the sidebar's chat rows.
// Every row that shows a room's RAM and CPU chart watches it; it reads every five seconds while at
// least one row watches and the window is in front, and stops when none do.
import { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import type { MemorySnapshot } from '../../../../shared/diagnostics/process-stats-types'
import { sumRoomUsage, type RoomUsage } from './room-usage'
import { appendRoomSample } from './room-usage-series'

const POLL_MS = 5000

type RoomUsagePollState = {
  snapshot: MemorySnapshot | null
  /** Goes up by one with each new reading, so each row adds one sample per reading. */
  seq: number
}

const useRoomUsagePoll = create<RoomUsagePollState>(() => ({ snapshot: null, seq: 0 }))

let watchers = 0
let stopPolling: (() => void) | null = null

function read(): void {
  // Tests and previews run without the app's bridge; the rows then show no chart.
  const memory = window.api?.memory
  if (!memory) {
    return
  }
  memory
    .getSnapshot()
    .then((snapshot) => {
      if (snapshot && watchers > 0) {
        useRoomUsagePoll.setState((state) => ({ snapshot, seq: state.seq + 1 }))
      }
    })
    .catch(() => undefined)
}

function watch(): () => void {
  watchers += 1
  if (watchers === 1) {
    // Reads at once, then every POLL_MS while the window shows; a hidden window reads nothing.
    stopPolling = installWindowVisibilityInterval({ run: read, intervalMs: POLL_MS })
  }
  return () => {
    watchers -= 1
    if (watchers === 0 && stopPolling !== null) {
      stopPolling()
      stopPolling = null
    }
  }
}

/** A row's samples, oldest first, kept across remounts so a folded list keeps its line. */
const seriesByRow = new Map<string, { seq: number; samples: readonly RoomUsage[] }>()
const NONE: readonly RoomUsage[] = []

/** The room's usage over the last readings; empty while off, or before the first reading. */
export function useRoomUsageSeries(
  rowKey: string,
  worktreeId: string,
  tabIds: ReadonlySet<string>,
  agentSessionIds: ReadonlySet<string>,
  active: boolean
): readonly RoomUsage[] {
  useEffect(() => (active ? watch() : undefined), [active])
  const snapshot = useRoomUsagePoll((state) => state.snapshot)
  const seq = useRoomUsagePoll((state) => state.seq)
  return useMemo(() => {
    if (!active || !snapshot) {
      return NONE
    }
    const known = seriesByRow.get(rowKey)
    if (known?.seq === seq) {
      return known.samples
    }
    const usage = sumRoomUsage(snapshot, worktreeId, tabIds, agentSessionIds)
    const samples = appendRoomSample(known?.samples ?? NONE, usage)
    seriesByRow.set(rowKey, { seq, samples })
    return samples
  }, [active, snapshot, seq, rowKey, worktreeId, tabIds, agentSessionIds])
}
