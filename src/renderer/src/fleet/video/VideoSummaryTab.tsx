// Forca fork: the video panel's Summary tab (fleet/plans/youtube.md, steps 1, 2, 5, 6): "In short"
// with key points or the detailed parts, the chapters with the one playing marked, what viewers
// say and the playlist. AI parts are labelled and fade in when they come after the panel opened.
import { useTranslate } from '@/i18n/use-translate'
import { chapterAt } from '../../../../shared/fleet/video/video-time'
import { useVideo, type VideoSession } from './video-store'
import { VideoTime } from './VideoTime'
import { useVideoSettings } from './video-settings'
import { VideoViewers } from './VideoViewers'
import { VideoPlaylistSection } from './VideoPlaylistSection'

function Label({ text, note }: { text: string; note?: string }): React.JSX.Element {
  return (
    <div className="mt-3 mb-1 flex items-center justify-between text-[11px] tracking-wide text-muted-foreground uppercase first:mt-0">
      <span>{text}</span>
      {note ? (
        <span
          data-video-ai=""
          className="rounded border border-border px-1 text-[10.5px] tracking-normal normal-case"
        >
          {note}
        </span>
      ) : null}
    </div>
  )
}

function Skeleton(): React.JSX.Element {
  return (
    <div data-video-summary-wait="" className="flex flex-col gap-2 py-1" aria-hidden>
      <div data-video-skeleton="" className="w-full" />
      <div data-video-skeleton="" className="w-11/12" />
      <div data-video-skeleton="" className="w-2/3" />
    </div>
  )
}

function DetailSwitch(): React.JSX.Element {
  const t = useTranslate()
  const detail = useVideo((s) => s.detail)
  const setDetail = useVideo((s) => s.setDetail)
  const options = [
    ['short', t('fleet.video.short', 'Short')],
    ['detailed', t('fleet.video.detailed', 'Detailed')]
  ] as const
  return (
    <span className="inline-flex overflow-hidden rounded-md border border-border text-[11px] tracking-normal normal-case">
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          data-video-detail={value}
          aria-pressed={detail === value}
          onClick={() => setDetail(value)}
          className={
            detail === value
              ? 'bg-primary px-1.5 text-primary-foreground'
              : 'px-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          }
        >
          {label}
        </button>
      ))}
    </span>
  )
}

export function VideoSummaryTab({
  pageId,
  session
}: {
  pageId: string
  session: VideoSession
}): React.JSX.Element {
  const t = useTranslate()
  const detail = useVideo((s) => s.detail)
  const now = useVideo((s) => s.time[pageId] ?? 0)
  const ai = useVideoSettings((s) => s.ai)
  const { info } = session
  const summary = ai ? session.summary : null
  const own = info?.chapters ?? []
  const chapters = own.length > 0 ? own : (summary?.chapters ?? [])
  const playing = chapterAt(chapters, now)
  const late = session.summaryLate ? { 'data-video-late': '' } : {}
  return (
    <div className="text-[13px] leading-relaxed">
      {summary ? (
        <div data-video-summary="" {...late}>
          <div className="mb-1 flex items-center justify-between text-[11px] tracking-wide text-muted-foreground uppercase">
            <span>{t('fleet.video.inShort', 'In short')}</span>
            <DetailSwitch />
          </div>
          <p className="m-0">{summary.short}</p>
          {detail === 'short' ? (
            <>
              <Label
                text={t('fleet.video.keyPoints', 'Key points')}
                note={t('fleet.video.ai', 'AI · from the transcript')}
              />
              <ul className="m-0 list-none p-0">
                {summary.points.map((point) => (
                  <li key={`${point.t}-${point.text}`} data-video-point="" className="flex py-1">
                    <VideoTime pageId={pageId} seconds={point.t} />
                    <span>{point.text}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <Label
                text={t('fleet.video.parts', 'Part by part')}
                note={t('fleet.video.ai', 'AI · from the transcript')}
              />
              {summary.sections.map((section) => (
                <div key={`${section.t}-${section.heading}`} data-video-section="" className="py-1">
                  <div className="flex items-baseline font-medium">
                    <VideoTime pageId={pageId} seconds={section.t} />
                    <span>{section.heading}</span>
                  </div>
                  <p className="m-0 text-muted-foreground">{section.text}</p>
                </div>
              ))}
            </>
          )}
        </div>
      ) : ai && session.summarizing ? (
        <>
          <Label text={t('fleet.video.inShort', 'In short')} />
          <Skeleton />
        </>
      ) : null}
      {chapters.length > 0 ? (
        <div data-video-chapters="" {...(own.length === 0 ? late : {})}>
          <Label
            text={t('fleet.video.chapters', 'Chapters')}
            note={own.length > 0 ? undefined : t('fleet.video.aiChapters', 'AI')}
          />
          {chapters.map((chapter, index) => (
            <div
              key={`${chapter.start}-${chapter.title}`}
              data-video-chapter=""
              {...(index === playing ? { 'data-now': '' } : {})}
              className={
                index === playing
                  ? '-mx-1.5 flex rounded-md bg-muted px-1.5 py-0.5 font-medium'
                  : '-mx-1.5 flex px-1.5 py-0.5'
              }
            >
              <VideoTime pageId={pageId} seconds={chapter.start} />
              <span>{chapter.title}</span>
            </div>
          ))}
        </div>
      ) : null}
      {!ai ? (
        <p className="m-0 mb-2 text-[12px] text-muted-foreground" data-video-summary-off="">
          {t('fleet.video.aiOff', 'AI summary is off in Settings › Video.')}
        </p>
      ) : null}
      {ai && !summary && !session.summarizing && chapters.length === 0 ? (
        <p className="m-0 text-muted-foreground" data-video-summary-empty="">
          {session.transcript.state === 'loading'
            ? t('fleet.video.reading', 'Reading the video…')
            : t('fleet.video.noSummary', 'No summary for this video yet.')}
        </p>
      ) : null}
      {info ? <VideoViewers pageId={pageId} info={info} /> : null}
      <VideoPlaylistSection pageId={pageId} session={session} />
    </div>
  )
}
