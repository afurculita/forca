// Forca fork: what the video panel keeps between runs (fleet/plans/youtube.md, steps 1 and 2):
// notes per video, and every model answer (summaries, translated lines, comments, playlists,
// moments), in localStorage, capped so they never grow forever. A kept answer is never asked again.
// Notes also go to a file per video in the app's data folder (`fleetVideo.notesWrite`), with no
// cap; the file wins when a panel opens, so the localStorage cap never loses a note.
import { create } from 'zustand'
import type { VideoSummary } from '../../../../shared/fleet/video/video-summary'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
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
  edit: (videoId: string, noteId: string, text: string) => void
  /** Puts the video's notes from its file in place (when the panel opens). */
  loadFile: (videoId: string) => Promise<void>
}

/** The video's notes to its file; a failed write keeps the localStorage copy. */
function writeFile(videoId: string, notes: VideoNote[]): void {
  void callRuntimeRpc(
    { kind: 'local' },
    'fleetVideo.notesWrite',
    { videoId, notes },
    { timeoutMs: 10_000 }
  ).catch(() => undefined)
}

/** One video's notes replaced (or removed when empty), kept last so the cap drops old videos. */
function withList(
  notes: Record<string, VideoNote[]>,
  videoId: string,
  list: VideoNote[]
): Record<string, VideoNote[]> {
  const rest = { ...notes }
  delete rest[videoId]
  return save(NOTES_KEY, list.length > 0 ? { ...rest, [videoId]: list } : rest, MAX_NOTED_VIDEOS)
}

export const useVideoNotes = create<NotesState>((set, get) => ({
  notes: load<VideoNote[]>(NOTES_KEY),
  add: (videoId, t, text) => {
    const id = createNonSecureContextUuid()
    const note: VideoNote = { id, t: Math.floor(t), text, at: Date.now() }
    const list = [...(get().notes[videoId] ?? []), note]
    set((s) => ({ notes: withList(s.notes, videoId, list) }))
    writeFile(videoId, list)
    return id
  },
  remove: (videoId, noteId) => {
    const list = (get().notes[videoId] ?? []).filter((note) => note.id !== noteId)
    set((s) => ({ notes: withList(s.notes, videoId, list) }))
    writeFile(videoId, list)
  },
  edit: (videoId, noteId, text) => {
    const list = (get().notes[videoId] ?? []).map((note) =>
      note.id === noteId ? { ...note, text } : note
    )
    set((s) => ({ notes: withList(s.notes, videoId, list) }))
    writeFile(videoId, list)
  },
  loadFile: async (videoId) => {
    const reply = await callRuntimeRpc<{ notes: VideoNote[] | null }>(
      { kind: 'local' },
      'fleetVideo.notesRead',
      { videoId },
      { timeoutMs: 10_000 }
    ).catch(() => null)
    if (!reply) {
      return
    }
    if (reply.notes) {
      const notes = reply.notes
      set((s) => ({ notes: withList(s.notes, videoId, notes) }))
      return
    }
    // No file yet: notes from before files existed move into one.
    const local = get().notes[videoId] ?? []
    if (local.length > 0) {
      writeFile(videoId, local)
    }
  }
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
  useKeptSummaries.getState().mark(key)
}

/** Summaries kept in this run, so what shows "Summary ready" draws again when one lands. */
const useKeptSummaries = create<{ kept: Record<string, true>; mark: (key: string) => void }>(
  (set) => ({
    kept: {},
    mark: (key) => set((state) => ({ kept: { ...state.kept, [key]: true } }))
  })
)

/** Whether a summary of this video in this language is kept (from before, or made this run). */
export function useSummaryKept(videoId: string, language: string): boolean {
  const key = summaryKey(videoId, language)
  const madeNow = useKeptSummaries((state) => state.kept[key] === true)
  return madeNow || savedSummary(videoId, language) !== null
}

/** Model answers kept between runs, by kind. Caps keep the whole store well under 2 MB. */
const RESULT_CAPS = {
  translations: 15,
  viewers: 100,
  playlists: 50,
  moments: 200
} as const

export type SavedKind = keyof typeof RESULT_CAPS

const results: Partial<Record<SavedKind, Record<string, unknown>>> = {}
const resultsKey = (kind: SavedKind): string => `forca.video.${kind}.v1`

/** A kept answer of this kind, if any. The caller checks its shape. */
export function savedResult(kind: SavedKind, key: string): unknown {
  results[kind] ??= load<unknown>(resultsKey(kind))
  return results[kind][key] ?? null
}

/** Keeps an answer; the newest ones win when the kind is full. */
export function keepResult(kind: SavedKind, key: string, value: unknown): void {
  const current = { ...(results[kind] ?? load<unknown>(resultsKey(kind))) }
  delete current[key]
  results[kind] = save(resultsKey(kind), { ...current, [key]: value }, RESULT_CAPS[kind])
}
