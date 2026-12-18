// Forca fork: the video panel's Notes tab (fleet/plans/youtube.md, steps 1 and 6). A note is taken
// at the moment the video is at, shown at the start of the box; Enter saves it. "With the frame"
// saves a picture of the video with it and stays as the person left it. Notes sit on the same time
// column as the Summary outline. Notes and frames stay per video on this machine. N anywhere in the
// panel starts a note; a click on a note's text edits it (Enter saves, Esc leaves it as it was).
import { useState } from 'react'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Checkbox } from '@/components/ui/checkbox'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import type { VideoNote } from './video-export'
import {
  dropFrame,
  frameOf,
  grabVideoFrame,
  keepFrame,
  rememberWithFrame,
  withFrameByDefault
} from './video-frames'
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
  const edit = useVideoNotes((s) => s.edit)
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [draft, setDraft] = useState('')
  // The time is caught when typing starts, so a slow note keeps its moment.
  const [at, setAt] = useState<number | null>(null)
  const [withFrame, setWithFrame] = useState(withFrameByDefault)
  const [saving, setSaving] = useState(false)
  const sorted = [...notes].sort((a, b) => a.t - b.t)

  /** Saves the note; with the frame on, a note may be only the frame. */
  const save = async (): Promise<void> => {
    const text = draft.trim()
    const moment = at ?? now
    let frame: string | null = null
    if (withFrame) {
      setSaving(true)
      frame = await grabVideoFrame(pageId)
      setSaving(false)
    }
    if (!text && !frame) {
      return
    }
    const id = add(videoId, moment, text)
    if (frame) {
      keepFrame(id, frame)
    }
    setDraft('')
    setAt(null)
  }

  return (
    <div className="text-[13px] leading-snug">
      <div className="rounded-lg border border-input focus-within:border-ring">
        <div className="flex items-start gap-2 px-2.5 pt-2">
          <span
            data-video-note-at=""
            className="mt-px shrink-0 rounded bg-secondary px-1.5 text-[11.5px] leading-[18px] font-semibold text-foreground tabular-nums"
          >
            {formatVideoTime(at ?? now)}
          </span>
          <textarea
            data-video-note-input=""
            value={draft}
            rows={2}
            aria-label={t('fleet.video.noteLabel', 'Note at {{time}}', {
              time: formatVideoTime(at ?? now)
            })}
            onChange={(event) => {
              setDraft(event.target.value)
              if (at === null) {
                setAt(now)
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void save()
              }
            }}
            placeholder={t('fleet.video.notePrompt', 'Write a note…')}
            className="block min-w-0 flex-1 resize-none bg-transparent text-[13px] leading-[20px] outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex items-center gap-2 px-2.5 pt-1 pb-2 text-[12px] text-muted-foreground">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <Checkbox
              data-video-note-frame=""
              checked={withFrame}
              onCheckedChange={(next) => {
                const on = next === true
                setWithFrame(on)
                rememberWithFrame(on)
              }}
              className="size-3.5"
            />
            {t('fleet.video.noteFrameToggle', 'With the frame')}
          </label>
          <span className="ml-auto">
            {saving
              ? t('fleet.video.noteSaving', 'Saving…')
              : t('fleet.video.noteEnter', 'Enter saves')}
          </span>
        </div>
      </div>
      {sorted.length === 0 ? (
        <p className="m-0 mt-3 text-muted-foreground">
          {t(
            'fleet.video.noNotesKey',
            'Notes you take here stay with this video. Press N anywhere in the panel to add one.'
          )}
        </p>
      ) : (
        <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
          {sorted.map((note) => {
            const frame = frameOf(note.id)
            return (
              <li
                key={note.id}
                data-video-note=""
                className="group flex items-start leading-[20px]"
              >
                <VideoTime pageId={pageId} seconds={note.t} />
                <div className="min-w-0 flex-1">
                  {editing?.id === note.id ? (
                    <textarea
                      data-video-note-edit=""
                      autoFocus
                      value={editing.text}
                      rows={Math.min(8, Math.max(2, editing.text.split('\n').length))}
                      onChange={(event) => setEditing({ id: note.id, text: event.target.value })}
                      onBlur={() => {
                        edit(videoId, note.id, editing.text.trim())
                        setEditing(null)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault()
                          event.currentTarget.blur()
                        } else if (event.key === 'Escape') {
                          event.preventDefault()
                          event.stopPropagation()
                          setEditing(null)
                        }
                      }}
                      className="block w-full resize-none rounded-md border border-input bg-transparent px-1.5 py-1 text-[13px] leading-[20px] outline-none focus:border-ring"
                    />
                  ) : (
                    <div
                      data-video-note-text=""
                      role="button"
                      tabIndex={0}
                      title={t('fleet.video.noteEditHint', 'Click to edit')}
                      onClick={() => setEditing({ id: note.id, text: note.text })}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          setEditing({ id: note.id, text: note.text })
                        }
                      }}
                      className={`cursor-text rounded leading-[20px] whitespace-pre-wrap hover:bg-muted ${note.text ? '' : 'text-muted-foreground'}`}
                    >
                      {note.text || (frame ? '' : t('fleet.video.noteEmpty', 'Add words…'))}
                    </div>
                  )}
                  {frame ? (
                    <img
                      data-video-note-image=""
                      src={frame}
                      alt={t('fleet.video.frameAlt', 'Frame at {{time}}', {
                        time: formatVideoTime(note.t)
                      })}
                      className={`block aspect-video w-full rounded-md bg-muted object-cover ${note.text ? 'mt-1.5' : ''}`}
                    />
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={t('fleet.video.deleteNote', 'Delete note')}
                  onClick={() => {
                    dropFrame(note.id)
                    remove(videoId, note.id)
                  }}
                  className="ml-1.5 self-start rounded p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-accent-foreground focus-visible:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
