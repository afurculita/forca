// Forca fork: the video panel's Summary tab (fleet/plans/youtube.md, steps 1, 2, 5, 6). The honest
// title and "In short" lead, marked once as written by AI. Then one outline on the video's time
// axis: chapters with the key points under them, or the detailed parts, with what is playing now
// marked. What viewers say and the playlist close it. AI parts fade in when they come late.
import { useTranslate } from '@/i18n/use-translate'
import type { VideoSummary } from '../../../../shared/fleet/video/video-summary'
import { chapterAt, type VideoChapter } from '../../../../shared/fleet/video/video-time'
import { retrySummary, seekVideo } from './video-actions'
import { useVideo, type VideoSession } from './video-store'
import { VideoTime } from './VideoTime'
import { useVideoSettings } from './video-settings'
import { VideoViewers } from './VideoViewers'
import { VideoPlaylistSection } from './VideoPlaylistSection'
import { SummaryHeading } from './VideoSummaryParts'

function Skeleton(): React.JSX.Element {
  return (
    <div data-video-summary-wait="" className="flex flex-col gap-2 py-1" aria-hidden>
      <div data-video-skeleton="" className="mb-1 w-3/4" style={{ height: 14 }} />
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
    ['short', t('fleet.video.pointsMode', 'Points')],
    ['detailed', t('fleet.video.partsMode', 'Parts')]
  ] as const
  return (
    <span className="ml-auto inline-flex overflow-hidden rounded-md border border-border">
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          data-video-detail={value}
          aria-pressed={detail === value}
          onClick={() => setDetail(value)}
          className={
            detail === value
              ? 'bg-secondary px-2 text-foreground'
              : 'px-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          }
        >
          {label}
        </button>
      ))}
    </span>
  )
}

type Row =
  | { kind: 'chapter'; t: number; title: string; index: number }
  | { kind: 'point'; t: number; text: string }
  | { kind: 'section'; t: number; heading: string; text: string }

/** Chapters with the key points in time order between them, or the detailed parts. */
function outlineRows(
  chapters: VideoChapter[],
  summary: VideoSummary | null,
  detailed: boolean
): Row[] {
  if (summary && detailed && summary.sections.length > 0) {
    return summary.sections.map((section) => ({ kind: 'section', ...section }))
  }
  const rows: Row[] = chapters.map((chapter, index) => ({
    kind: 'chapter',
    t: chapter.start,
    title: chapter.title,
    index
  }))
  for (const point of summary?.points ?? []) {
    rows.push({ kind: 'point', t: point.t, text: point.text })
  }
  // A chapter comes before a point at the same moment.
  return rows.sort((a, b) => a.t - b.t || (a.kind === 'chapter' ? -1 : 1))
}

function Dot({ kind }: { kind: 'chapter' | 'point' }): React.JSX.Element {
  return (
    <span data-video-dot-cell="" className="flex h-[21px] w-[11px] shrink-0 items-center">
      <span data-video-dot={kind} />
    </span>
  )
}

/** Each row's index among the section rows; -1 for other rows. */
function sectionIndexes(rows: readonly Row[]): number[] {
  let count = -1
  return rows.map((item) => {
    if (item.kind !== 'section') {
      return -1
    }
    count += 1
    return count
  })
}

function Outline({
  pageId,
  rows,
  playing,
  late
}: {
  pageId: string
  rows: Row[]
  /** The chapter or part playing now, by its index among rows of its kind. */
  playing: number
  late: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const now = (on: boolean) => (on ? { 'data-now': '' } : {})
  // A click anywhere on a row jumps the video there, like a transcript line.
  const row = '-mx-2 flex cursor-pointer items-start rounded-md px-2 leading-[21px] hover:bg-muted'
  const jump = (seconds: number) => () => seekVideo(pageId, seconds)
  const sectionIndex = sectionIndexes(rows)
  return (
    <ol
      data-video-outline=""
      data-video-chapters=""
      {...(late ? { 'data-video-late': '' } : {})}
      className="m-0 list-none p-0"
    >
      {rows.map((item, index) => {
        if (item.kind === 'point') {
          return (
            <li
              key={`p-${item.t}-${item.text}`}
              data-video-point=""
              onClick={jump(item.t)}
              className={`${row} py-0.5`}
            >
              <VideoTime pageId={pageId} seconds={item.t} />
              <Dot kind="point" />
              <span className="ml-2.5 min-w-0">{item.text}</span>
            </li>
          )
        }
        if (item.kind === 'section') {
          const on = sectionIndex[index] === playing
          return (
            <li
              key={`s-${item.t}-${item.heading}`}
              data-video-section=""
              {...now(on)}
              onClick={jump(item.t)}
              className={`${row} py-1 ${on ? 'bg-muted' : ''}`}
            >
              <VideoTime pageId={pageId} seconds={item.t} />
              <Dot kind="chapter" />
              <div className="ml-2.5 min-w-0">
                <div className="font-medium">{item.heading}</div>
                <p className="m-0 text-muted-foreground">{item.text}</p>
              </div>
            </li>
          )
        }
        const on = item.index === playing
        return (
          <li
            key={`c-${item.t}-${item.title}`}
            data-video-chapter=""
            {...now(on)}
            onClick={jump(item.t)}
            className={`${row} mt-1.5 py-0.5 font-medium first:mt-0 ${on ? 'bg-muted' : ''}`}
          >
            <VideoTime pageId={pageId} seconds={item.t} />
            <Dot kind="chapter" />
            <span className="ml-2.5 min-w-0">
              {item.title}
              {on ? (
                <span className="ml-2 text-[11px] font-normal text-muted-foreground">
                  {t('fleet.video.playing', 'Playing')}
                </span>
              ) : null}
            </span>
          </li>
        )
      })}
    </ol>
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
  const rows = outlineRows(chapters, summary, detail === 'detailed')
  const parts = rows.some((row) => row.kind === 'section')
  const playing = parts
    ? chapterAt(
        rows.map((row) => ({ start: row.t, title: '' })),
        now
      )
    : chapterAt(chapters, now)
  const late = session.summaryLate ? { 'data-video-late': '' } : {}
  return (
    <div className="text-[13px] leading-relaxed">
      {summary ? (
        <div data-video-summary="" {...late}>
          {summary.title ? (
            <h2
              data-video-honest-title=""
              className="m-0 text-[15px] leading-snug font-semibold tracking-[-0.005em]"
            >
              {summary.title}
            </h2>
          ) : null}
          <p className="m-0 mt-1.5 text-[13.5px] leading-relaxed">{summary.short}</p>
          <div className="mt-2.5 flex items-center text-[11.5px] text-muted-foreground">
            <DetailSwitch />
          </div>
        </div>
      ) : ai && session.summarizing ? (
        <Skeleton />
      ) : ai && session.summaryFailed ? (
        <p
          data-video-summary-failed=""
          className="m-0 mb-3 flex items-center gap-2 text-[12.5px] text-muted-foreground"
        >
          {t('fleet.video.summaryFailed', 'Could not sum this up.')}
          <button
            type="button"
            data-video-summary-retry=""
            onClick={() => retrySummary(pageId)}
            className="rounded px-1.5 py-0.5 font-medium text-foreground underline decoration-muted-foreground/50 underline-offset-2 hover:bg-muted"
          >
            {t('fleet.video.summaryRetry', 'Try again')}
          </button>
        </p>
      ) : null}
      {!ai ? (
        <p className="m-0 mb-3 text-[12px] text-muted-foreground" data-video-summary-off="">
          {t('fleet.video.summaryOff', 'The summary is off in Settings › Video.')}
        </p>
      ) : null}
      {ai && !summary && !session.summarizing && !session.summaryFailed && chapters.length === 0 ? (
        <p className="m-0 text-muted-foreground" data-video-summary-empty="">
          {session.transcript.state === 'loading'
            ? t('fleet.video.reading', 'Reading the video…')
            : session.transcript.state === 'none'
              ? t('fleet.video.noTranscriptSummary', 'No transcript, so no summary.')
              : t('fleet.video.noSummary', 'No summary for this video yet.')}
        </p>
      ) : null}
      {rows.length > 0 ? (
        <>
          {summary || session.summarizing ? (
            <SummaryHeading text={t('fleet.video.outline', 'Outline')} />
          ) : (
            <div className="mb-2 text-[12.5px] font-semibold">
              {t('fleet.video.chapters', 'Chapters')}
            </div>
          )}
          <Outline
            pageId={pageId}
            rows={rows}
            playing={playing}
            late={own.length === 0 && session.summaryLate}
          />
        </>
      ) : null}
      {info ? <VideoViewers pageId={pageId} info={info} /> : null}
      <VideoPlaylistSection pageId={pageId} session={session} />
    </div>
  )
}
