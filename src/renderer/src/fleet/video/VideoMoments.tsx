// Forca fork: the answer to "✦ Find a moment" above the transcript (fleet/plans/youtube.md,
// step 3): a short answer marked AI and the moments that answer the question, best first. Each
// moment's time jumps the video. While the model works, a quiet placeholder shows.
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { VideoMoments as Moments } from '../../../../shared/fleet/video/video-moments'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import { seekVideo } from './video-actions'
import { findMoments, keptMoments } from './video-moments-client'
import type { VideoInfo } from './video-transcript'
import { VideoTime } from './VideoTime'

type Found =
  | { question: string; state: 'asking' }
  | { question: string; state: 'failed' }
  | { question: string; state: 'done'; result: Moments }

export function VideoMoments({
  pageId,
  info,
  lines,
  question,
  onClose
}: {
  pageId: string
  info: VideoInfo
  lines: VideoLine[]
  question: string
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [found, setFound] = useState<Found>(() => {
    const result = keptMoments(info.videoId, question)
    return result ? { question, state: 'done', result } : { question, state: 'asking' }
  })
  useEffect(() => {
    let live = true
    const result = keptMoments(info.videoId, question)
    setFound(result ? { question, state: 'done', result } : { question, state: 'asking' })
    if (!result) {
      void findMoments(pageId, info, lines, question).then((answer) => {
        if (live) {
          setFound(
            answer ? { question, state: 'done', result: answer } : { question, state: 'failed' }
          )
        }
      })
    }
    return () => {
      live = false
    }
  }, [pageId, info, lines, question])

  return (
    <div
      data-video-moments={found.state}
      className="mb-2 rounded-lg border border-border bg-card px-2.5 py-2 text-[13px] text-card-foreground"
    >
      <div className="mb-1 flex items-start gap-2 text-[11px] text-muted-foreground">
        <span className="min-w-0 flex-1 truncate">
          ✦ {t('fleet.video.momentsFor', 'Moments for “{{question}}”', { question })}
        </span>
        <span className="rounded border border-border px-1 text-[10.5px]">
          {t('fleet.video.aiShort', 'AI')}
        </span>
        <button
          type="button"
          aria-label={t('fleet.video.closeMoments', 'Close the moments')}
          onClick={onClose}
          className="rounded hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {found.state === 'asking' ? (
        <div data-video-moments-wait="" className="flex flex-col gap-2 py-1" aria-hidden>
          <div data-video-skeleton="" className="w-11/12" />
          <div data-video-skeleton="" className="w-2/3" />
        </div>
      ) : found.state === 'failed' ? (
        <p className="m-0 text-muted-foreground">
          {t('fleet.video.momentsFailed', 'No answer this time.')}
        </p>
      ) : found.result.moments.length === 0 ? (
        <p className="m-0 text-muted-foreground" data-video-moments-none="">
          {t('fleet.video.momentsNone', 'This video does not seem to cover that.')}
        </p>
      ) : (
        <div data-video-late="">
          {found.result.answer ? (
            <p className="mt-0 mb-1.5" data-video-moments-answer="">
              {found.result.answer}
            </p>
          ) : null}
          {found.result.moments.map((moment) => (
            <div
              key={moment.t}
              data-video-moment=""
              onClick={() => seekVideo(pageId, moment.t)}
              className="-mx-1.5 flex cursor-pointer items-baseline rounded-md px-1.5 py-[3px] hover:bg-muted"
            >
              <VideoTime pageId={pageId} seconds={moment.t} />
              <span>{moment.why}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
