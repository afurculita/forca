// Forca fork: video notes kept as one JSON file per video in the app's data folder
// (fleet/plans/youtube.md, "Notes"). No cap, and a bad write hurts one video only. The renderer
// still keeps a copy in localStorage for a fast first paint; the file is what counts.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import { z } from 'zod'

const DIR_NAME = 'forca-video-notes'
const VIDEO_ID = /^[A-Za-z0-9_-]{1,40}$/

export const VideoNoteFileSchema = z.object({
  id: z.string().min(1).max(100),
  t: z.number().min(0).max(1_000_000),
  text: z.string().max(20_000),
  at: z.number().min(0)
})

export type VideoNoteFile = z.infer<typeof VideoNoteFileSchema>

const FileSchema = z.object({ videoId: z.string(), notes: z.array(VideoNoteFileSchema) })

function notesDir(): string {
  // Not `electron`: these methods also run in the plain-Node backend process.
  return join(getAppEnvironment().getPath('userData'), DIR_NAME)
}

function notesPath(videoId: string): string | null {
  return VIDEO_ID.test(videoId) ? join(notesDir(), `${videoId}.json`) : null
}

/** The video's notes, or null when it has no file yet (or the file cannot be read). */
export async function readVideoNotes(videoId: string): Promise<VideoNoteFile[] | null> {
  const path = notesPath(videoId)
  if (!path) {
    return null
  }
  try {
    const parsed = FileSchema.safeParse(JSON.parse(await readFile(path, 'utf8')))
    return parsed.success ? parsed.data.notes : null
  } catch {
    return null
  }
}

/** Writes the video's notes; no notes removes the file. Written beside and renamed, so a crash
 * mid-write leaves the old file. */
export async function writeVideoNotes(videoId: string, notes: VideoNoteFile[]): Promise<boolean> {
  const path = notesPath(videoId)
  if (!path) {
    return false
  }
  if (notes.length === 0) {
    await rm(path, { force: true })
    return true
  }
  await mkdir(notesDir(), { recursive: true })
  const temp = `${path}.${process.pid}.tmp`
  await writeFile(temp, `${JSON.stringify({ videoId, notes }, null, 2)}\n`, 'utf8')
  await rename(temp, path)
  return true
}
