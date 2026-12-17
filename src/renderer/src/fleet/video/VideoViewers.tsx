// Forca fork: "What viewers say" at the end of the Summary tab (fleet/plans/youtube.md, step 5).
// When enough comments are already loaded on the page it fills in by itself; otherwise one click
// loads the first comments and sums them up. Hidden with the AI parts or with hidden comments.
import { useEffect } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { parseVideoTime } from '../../../../shared/fleet/video/video-time'
import { useVideoSettings } from './video-settings'
import type { VideoInfo } from './video-transcript'
import { sumUpViewers, useVideoViewers } from './video-viewers'
import { VideoTime } from './VideoTime'
import { RunRow, SummaryHeading } from './VideoSummaryParts'

const TIME_MARK = /\[(\d{1,2}(?::\d{2}){1,2})\]/

/** Text with its [m:ss] marks as time chips that jump the video. */
function TimedText({ pageId, text }: { pageId: string; text: string }): React.JSX.Element {
  const parts = text.split(TIME_MARK)
  return (
    <>
      {parts.map((part, index) => {
        const seconds = index % 2 === 1 ? parseVideoTime(part) : null
        return seconds === null ? (
          <span key={index}>{index % 2 === 1 ? `[${part}]` : part}</span>
        ) : (
          <VideoTime key={index} pageId={pageId} seconds={seconds} inline />
        )
      })}
    </>
  )
}

export function VideoViewers({
  pageId,
  info
}: {
  pageId: string
  info: VideoInfo
}): React.JSX.Element | null {
  const t = useTranslate()
  const ai = useVideoSettings((s) => s.ai)
  const hidden = useVideoSettings((s) => s.hideComments)
  const found = useVideoViewers((s) => s.byVideo[info.videoId])
  const shown = ai && !hidden
  useEffect(() => {
    if (shown && !useVideoViewers.getState().byVideo[info.videoId]) {
      void sumUpViewers(pageId, info, false)
    }
  }, [shown, pageId, info])
  if (!shown) {
    return null
  }
  return (
    <section data-video-viewers={found?.state ?? 'idle'}>
      <SummaryHeading
        text={t('fleet.video.viewers', 'What viewers say')}
        note={
          found?.state === 'ready'
            ? t('fleet.video.viewersCount', 'From {{count}} comments', {
                count: found.count,
                defaultValue_one: 'From {{count}} comment'
              })
            : undefined
        }
      />
      {found?.state === 'ready' ? (
        <div data-video-late="">
          {found.result.overview ? <p className="m-0">{found.result.overview}</p> : null}
          <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
            {found.result.points.map((point) => (
              <li key={point} data-video-viewer-point="" className="flex gap-2">
                <span
                  aria-hidden
                  className="mt-[9px] size-[3px] shrink-0 rounded-full bg-muted-foreground"
                />
                <span>
                  <TimedText pageId={pageId} text={point} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : found?.state === 'reading' ? (
        <p className="m-0 text-muted-foreground">
          {t('fleet.video.viewersReading', 'Reading the comments…')}
        </p>
      ) : found?.state === 'failed' ? (
        <p className="m-0 text-muted-foreground">
          {t('fleet.video.viewersFailed', 'No summary of the comments this time.')}
        </p>
      ) : (
        <div>
          <RunRow
            data-video-viewers-load=""
            label={t('fleet.video.viewersRun', 'Sum up the comments')}
            note={t('fleet.video.viewersRunNote', 'Reads up to 100')}
            onClick={() => void sumUpViewers(pageId, info, true)}
          />
          {found?.state === 'none' ? (
            <p className="m-0 mt-1.5 text-[12px] text-muted-foreground">
              {t('fleet.video.viewersNone', 'No comments loaded on the page.')}
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}
