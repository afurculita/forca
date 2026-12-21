// Calls: transcripts of meetings that Forca takes in (fleet/plans/calls.md).

/** Where a call came from. Zoom, Meet and Slack come later (FOR-490). */
export type CallSource = 'krisp' | 'file'

/** Where a call is in its life. Phase 1 uses new, assigned and ignored. */
export type CallState = 'new' | 'assigned' | 'extracted' | 'reviewed' | 'applied' | 'ignored'

/** The call belongs to the person, not a project (recruiters, interviews). */
export const CALL_OWNER_YOU = 'you'

export type CallSegment = {
  /** Speaker label as the source wrote it, e.g. "Speaker 1". Empty when unknown. */
  speaker: string
  /** Time from the start of the call, in milliseconds. Null when the source has no times. */
  startMs: number | null
  text: string
}

export type CallTranscript = {
  segments: CallSegment[]
}

export type CallMeta = {
  id: string
  source: CallSource
  /** What identifies the call at its source (Krisp folder name, file path), used to skip repeats. */
  sourceKey: string
  title: string
  /** ISO time the call started, when known. */
  startedAt: string | null
  durationMs: number | null
  /** Project id (memory project slug), CALL_OWNER_YOU, or null while unassigned. */
  owner: string | null
  state: CallState
  /** Speaker label to real name, e.g. { "Speaker 1": "Katrina" }. */
  speakerNames: Record<string, string>
  importedAt: string
}

/** What a parser returns before the store gives the call an id. */
export type ParsedCall = {
  title: string | null
  startedAt: string | null
  durationMs: number | null
  transcript: CallTranscript
}

/** Distinct speaker labels in the order they first speak. */
export function listSpeakerLabels(transcript: CallTranscript): string[] {
  const seen = new Set<string>()
  for (const segment of transcript.segments) {
    if (segment.speaker) {
      seen.add(segment.speaker)
    }
  }
  return [...seen]
}

/** The name to show for a speaker label: the saved name, else the label. */
export function speakerDisplayName(meta: Pick<CallMeta, 'speakerNames'>, label: string): string {
  return meta.speakerNames[label]?.trim() || label
}

/** "1:02:03" or "2:03" for a time in ms. */
export function formatCallTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
