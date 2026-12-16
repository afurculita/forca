// Forca fork: the video panel's Notes tab (fleet/plans/youtube.md, step 1). A note is taken at the
// moment the video is at; Enter saves it. Notes stay per video on this machine.
import { useState } from 'react'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import type { VideoNote } from './video-export'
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
  const sorted = [...notes].sort((a, b) => a.t - b.t)

  const save = (): void => {
    const text = draft.trim()
    if (text) {
      add(videoId, at ?? now, text)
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
            <span className="min-w-0 flex-1 whitespace-pre-wrap">{note.text}</span>
            <button
              type="button"
              aria-label={t('fleet.video.deleteNote', 'Delete note')}
              onClick={() => remove(videoId, note.id)}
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
