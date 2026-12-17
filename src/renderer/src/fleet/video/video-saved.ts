// Forca fork: what the video panel keeps between runs (fleet/plans/youtube.md, steps 1 and 2):
// notes per video and AI summaries per video, in localStorage, capped so they never grow forever.
import { create } from 'zustand'
import type { VideoSummary } from '../../../../shared/fleet/video/video-summary'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import type { VideoNote } from './video-export'

const NOTES_KEY = 'forca.video.notes'
const SUMMARIES_KEY = 'forca.video.summaries'
const MAX_NOTED_VIDEOS = 300
const MAX_SUMMARIES = 100

function load<T>(key: string): Record<string, T> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '{}')
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, T>)
      : {}
  } catch {
    return {}
  }
}

/** Keeps the newest `max` keys (insertion order) and writes them. */
function save<T>(key: string, record: Record<string, T>, max: number): Record<string, T> {
  const keys = Object.keys(record)
  const kept =
    keys.length > max ? Object.fromEntries(keys.slice(-max).map((k) => [k, record[k]])) : record
  try {
    window.localStorage.setItem(key, JSON.stringify(kept))
  } catch {
    // Storage full or off: kept for this run only.
  }
  return kept as Record<string, T>
}

type NotesState = {
  /** Video id -> its notes, oldest first. */
  notes: Record<string, VideoNote[]>
  /** Gives back the new note's id (a frame grab is kept under it). */
  add: (videoId: string, t: number, text: string) => string
  remove: (videoId: string, noteId: string) => void
}

export const useVideoNotes = create<NotesState>((set) => ({
  notes: load<VideoNote[]>(NOTES_KEY),
  add: (videoId, t, text) => {
    const id = createNonSecureContextUuid()
    set((s) => {
      const note: VideoNote = {
        id,
        t: Math.floor(t),
        text,
        at: Date.now()
      }
      const rest = { ...s.notes }
      const list = [...(rest[videoId] ?? []), note]
      // Re-inserted last, so the cap drops videos noted longest ago.
      delete rest[videoId]
      return { notes: save(NOTES_KEY, { ...rest, [videoId]: list }, MAX_NOTED_VIDEOS) }
    })
    return id
  },
  remove: (videoId, noteId) =>
    set((s) => {
      const list = (s.notes[videoId] ?? []).filter((note) => note.id !== noteId)
      const rest = { ...s.notes }
      delete rest[videoId]
      return {
        notes: save(
          NOTES_KEY,
          list.length > 0 ? { ...rest, [videoId]: list } : rest,
          MAX_NOTED_VIDEOS
        )
      }
    })
}))

let summaries: Record<string, VideoSummary> | null = null

/** Summaries are kept by video and the language they are written in. */
const summaryKey = (videoId: string, language: string): string => `${videoId}:${language}`

/** A kept summary for this video in this language, if any. */
export function savedSummary(videoId: string, language: string): VideoSummary | null {
  summaries ??= load<VideoSummary>(SUMMARIES_KEY)
  return summaries[summaryKey(videoId, language)] ?? null
}

export function keepSummary(videoId: string, language: string, summary: VideoSummary): void {
  const key = summaryKey(videoId, language)
  const current = { ...(summaries ?? load<VideoSummary>(SUMMARIES_KEY)) }
  delete current[key]
  summaries = save(SUMMARIES_KEY, { ...current, [key]: summary }, MAX_SUMMARIES)
}
