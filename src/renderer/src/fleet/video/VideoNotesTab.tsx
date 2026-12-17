// Forca fork: the video panel's Notes tab (fleet/plans/youtube.md, steps 1 and 6). A note is taken
// at the moment the video is at; Enter saves it, the camera saves it with the frame on screen.
// Notes and frames stay per video on this machine.
import { useState } from 'react'
import { Camera, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import type { VideoNote } from './video-export'
import { dropFrame, frameOf, grabVideoFrame, keepFrame } from './video-frames'
import { useVideoNotes } from './video-saved'
import { useVideo } from './video-store'
import { VideoTime } from './VideoTime'

const NO_NOTES: VideoNote[] = []

export function VideoNotesTab({
  pageId,
  videoId
}: {
  pageId: string
  videoId: string
}): React.JSX.Element {
  const t = useTranslate()
  const now = useVideo((s) => s.time[pageId] ?? 0)
  const notes = useVideoNotes((s) => s.notes[videoId] ?? NO_NOTES)
  const add = useVideoNotes((s) => s.add)
  const remove = useVideoNotes((s) => s.remove)
  const [draft, setDraft] = useState('')
  // The time is caught when typing starts, so a slow note keeps its moment.
  const [at, setAt] = useState<number | null>(null)
  const [grabbing, setGrabbing] = useState(false)
  const sorted = [...notes].sort((a, b) => a.t - b.t)

  const save = (): void => {
    const text = draft.trim()
    if (text) {
      add(videoId, at ?? now, text)
    }
    setDraft('')
    setAt(null)
  }

  /** Saves the note (text optional) with the frame the video shows now. */
  const saveWithFrame = async (): Promise<void> => {
    setGrabbing(true)
    const frame = await grabVideoFrame(pageId)
    setGrabbing(false)
    const text = draft.trim()
    if (!frame && !text) {
      return
    }
    const id = add(videoId, at ?? now, text)
    if (frame) {
      keepFrame(id, frame)
    }
    setDraft('')
    setAt(null)
  }

  return (
    <div className="text-[13px] leading-snug">
      <div className="mb-2 rounded-lg border border-input focus-within:border-ring">
        <textarea
          data-video-note-input=""
          value={draft}
          rows={2}
          onChange={(event) => {
            setDraft(event.target.value)
            if (at === null) {
              setAt(now)
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              save()
            }
          }}
          placeholder={t('fleet.video.notePlaceholder', 'Note at {{time}} (Enter saves)', {
            time: formatVideoTime(at ?? now)
          })}
          className="block w-full resize-none bg-transparent px-2 py-1.5 text-[13px] outline-none placeholder:text-muted-foreground"
        />
        <div className="flex justify-end px-1.5 pb-1">
          <button
            type="button"
            data-video-note-frame=""
            disabled={grabbing}
            onClick={() => void saveWithFrame()}
            title={t('fleet.video.noteWithFrame', 'Save with the frame on screen')}
            className="inline-flex items-center gap-1 rounded px-1 text-[11.5px] text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
          >
            <Camera className="size-3.5" aria-hidden />
            {t('fleet.video.addFrame', 'With frame')}
          </button>
        </div>
      </div>
      {sorted.length === 0 ? (
        <p className="m-0 text-muted-foreground">
          {t('fleet.video.noNotes', 'Notes you take here stay with this video.')}
        </p>
      ) : (
        sorted.map((note) => (
          <div
            key={note.id}
            data-video-note=""
            className="group mb-1.5 flex items-start rounded-lg border border-border px-2 py-1.5"
          >
            <VideoTime pageId={pageId} seconds={note.t} />
            <span className="min-w-0 flex-1 whitespace-pre-wrap">
              {note.text}
              {frameOf(note.id) ? (
                <img
                  data-video-note-image=""
                  src={frameOf(note.id) ?? undefined}
                  alt={t('fleet.video.frameAlt', 'Frame at {{time}}', {
                    time: formatVideoTime(note.t)
                  })}
                  className="mt-1 block w-full rounded border border-border"
                />
              ) : null}
            </span>
            <button
              type="button"
              aria-label={t('fleet.video.deleteNote', 'Delete note')}
              onClick={() => {
                dropFrame(note.id)
                remove(videoId, note.id)
              }}
              className="ml-1 rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))
      )}
    </div>
  )
}
