// Forca fork: what the calls search and the prep card return (fleet/plans/calls.md, phase 3).
import type { CallItemKind } from './call-items'

export type CallSearchHit = {
  callId: string
  title: string
  startedAt: string | null
  owner: string | null
  speaker: string
  startMs: number | null
  /** The matching line, cut to a readable length. */
  snippet: string
}

export type CallPrepItem = {
  kind: CallItemKind
  text: string
  owner: string | null
  callId: string
  callTitle: string
  callDay: string
  startMs: number | null
}

/** What is still open from a project's earlier calls, for the next call about it. */
export type CallPrep = {
  owner: string
  calls: number
  lastCall: { id: string; title: string; day: string } | null
  /** Open questions, other people's action items and follow-ups not sent to a task. */
  open: CallPrepItem[]
  decisions: CallPrepItem[]
}

export type CallUpcoming = {
  title: string
  start: string
  end: string
  /** The project the event looks like, or null. */
  owner: string | null
  prep: CallPrep | null
}

/** connected is false when no Google account is connected in Orca. */
export type CallUpcomingResult = { connected: boolean; events: CallUpcoming[] }
