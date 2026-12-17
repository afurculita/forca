// Forca fork: the video panel's Transcript tab (fleet/plans/youtube.md, step 1). Lines sit under
// their chapters; the line being said is marked and kept in view until the person scrolls away
// ("Back to now" returns). Click a line to jump there. Search marks matches and steps through them;
// "✦ Find a moment" (⌘Enter) asks the model instead and shows the moments that answer (step 3).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Search, Sparkles } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { VideoChapter } from '../../../../shared/fleet/video/video-time'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import { seekVideo } from './video-actions'
import { useVideo } from './video-store'
import { groupByChapter, lineAt, searchLines, type VideoInfo } from './video-transcript'
import { VideoMoments } from './VideoMoments'
import { VideoTime } from './VideoTime'
import { useVideoSettings } from './video-settings'
import { videoLanguage } from './video-languages'
import { useLineTranslations } from './video-translations'

/** After the person scrolls, the list stops following the video for this long. */
const HAND_SCROLL_MS = 6000

function Marked({ text, words }: { text: string; words: string[] }): React.JSX.Element {
  if (words.length === 0) {
    return <>{text}</>
  }
  const pattern = new RegExp(
    `(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'gi'
  )
  return (
    <>
      {text
        .split(pattern)
        .map((part, index) =>
          index % 2 === 1 ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>
        )}
    </>
  )
}

export function VideoTranscriptTab({
  pageId,
  info,
  lines,
  chapters,
  scroller
}: {
  pageId: string
  info: VideoInfo
  lines: VideoLine[]
  chapters: VideoChapter[]
  scroller: HTMLElement | null
}): React.JSX.Element {
  const t = useTranslate()
  const now = useVideo((s) => s.time[pageId] ?? 0)
  const [query, setQuery] = useState('')
  const [hit, setHit] = useState(0)
  const [byHand, setByHand] = useState(false)
  // The question sent to "Find a moment"; while it shows, word search is off.
  const [asked, setAsked] = useState<string | null>(null)
  // Settings › Video can turn the AI parts off: then search is words only.
  const ai = useVideoSettings((s) => s.ai)
  const asking = ai ? asked : null
  // Step 5: a translated line under each line, filled in around where the video plays.
  const translated = useLineTranslations(pageId, info.videoId, lines, now)
  const language = useVideoSettings((s) => videoLanguage(s.translateTo))
  const groups = useMemo(() => groupByChapter(lines, chapters), [lines, chapters])
  const hits = useMemo(() => (asking ? [] : searchLines(lines, query)), [asking, lines, query])
  const words = useMemo(
    () => (asking ? [] : query.toLowerCase().split(/\s+/).filter(Boolean)),
    [asking, query]
  )
  const current = lineAt(lines, now)
  const following = !byHand && hits.length === 0
  const listRef = useRef<HTMLDivElement>(null)
  const ownScroll = useRef(0)
  const handTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const scrollToLine = useCallback(
    (index: number): void => {
      const node = listRef.current?.querySelector<HTMLElement>(`[data-video-line="${index}"]`)
      if (node && scroller) {
        ownScroll.current = Date.now()
        const top =
          scroller.scrollTop +
          node.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top -
          scroller.clientHeight / 3
        scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
      }
    },
    [scroller]
  )

  // Only a new line or a new follow state moves the list.
  useEffect(() => {
    if (following && current >= 0) {
      scrollToLine(current)
    }
  }, [current, following, scrollToLine])

  useEffect(() => {
    if (hits.length > 0) {
      scrollToLine(hits[Math.min(hit, hits.length - 1)] ?? 0)
    }
  }, [hits, hit, scrollToLine])

  useEffect(() => {
    if (!scroller) {
      return
    }
    // Wheel and touch mean a person scrolled; our own smooth scroll does not count.
    const onHand = (): void => {
      if (Date.now() - ownScroll.current > 400) {
        setByHand(true)
        if (handTimer.current) {
          clearTimeout(handTimer.current)
        }
        handTimer.current = setTimeout(() => setByHand(false), HAND_SCROLL_MS)
      }
    }
    scroller.addEventListener('wheel', onHand, { passive: true })
    scroller.addEventListener('touchmove', onHand, { passive: true })
    return () => {
      scroller.removeEventListener('wheel', onHand)
      scroller.removeEventListener('touchmove', onHand)
      if (handTimer.current) {
        clearTimeout(handTimer.current)
      }
    }
  }, [scroller])

  const ask = (): void => {
    const question = query.trim()
    if (question && ai) {
      setAsked(question)
    }
  }

  const step = (by: number): void => {
    if (hits.length > 0) {
      setHit((value) => (value + by + hits.length) % hits.length)
    }
  }

  return (
    <div className="text-[13px] leading-snug">
      <div className="sticky top-0 z-10 -mx-3 -mt-2.5 mb-1 bg-background px-3 pt-2.5 pb-1.5">
        <label className="flex items-center gap-1.5 rounded-md border border-input px-2 py-1 text-muted-foreground focus-within:border-ring">
          <Search className="size-3.5 shrink-0" aria-hidden />
          <input
            data-video-search=""
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setHit(0)
              setAsked(null)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                ask()
              } else if (event.key === 'Enter') {
                step(event.shiftKey ? -1 : 1)
              } else if (event.key === 'Escape' && query) {
                event.stopPropagation()
                setQuery('')
                setAsked(null)
              }
            }}
            placeholder={
              ai
                ? t('fleet.video.searchOrAsk', 'Search, or ask with ⌘Enter')
                : t('fleet.video.searchOnly', 'Search the transcript')
            }
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query && !asking && hits.length > 0 ? (
            <>
              <span data-video-hits="" className="shrink-0 text-[11px] tabular-nums">
                {t('fleet.video.hitOf', '{{at}} of {{count}}', {
                  at: Math.min(hit, hits.length - 1) + 1,
                  count: hits.length
                })}
              </span>
              <button
                type="button"
                aria-label={t('fleet.video.prevHit', 'Previous match')}
                onClick={() => step(-1)}
              >
                <ChevronUp className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={t('fleet.video.nextHit', 'Next match')}
                onClick={() => step(1)}
              >
                <ChevronDown className="size-3.5" />
              </button>
            </>
          ) : null}
          {query && !asking && ai ? (
            <button
              type="button"
              data-video-find-moment=""
              aria-label={t('fleet.video.findMoment', 'Find a moment (⌘Enter)')}
              title={t('fleet.video.findMoment', 'Find a moment (⌘Enter)')}
              onClick={ask}
              className="inline-flex shrink-0 items-center gap-1 rounded px-1 text-[11px] text-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <Sparkles className="size-3.5" aria-hidden />
              {hits.length === 0 ? t('fleet.video.findMomentShort', 'Find a moment') : null}
            </button>
          ) : null}
        </label>
        {translated && language ? (
          <p data-video-translation-note="" className="m-0 mt-1 text-[11px] text-muted-foreground">
            {t('fleet.video.translatedInto', 'Translated into {{language}} · AI', {
              language: language.native
            })}
          </p>
        ) : null}
      </div>
      {asking ? (
        <VideoMoments
          pageId={pageId}
          info={info}
          lines={lines}
          question={asking}
          onClose={() => setAsked(null)}
        />
      ) : null}
      <div ref={listRef} className="relative">
        {groups.map((group) => (
          <section key={group.from}>
            {group.chapter ? (
              <h3 className="mt-2.5 mb-0.5 text-[12px] font-semibold">{group.chapter.title}</h3>
            ) : null}
            {lines.slice(group.from, group.to).map((line, offset) => {
              const index = group.from + offset
              return (
                <div
                  key={index}
                  data-video-line={index}
                  {...(index === current ? { 'data-now': '' } : {})}
                  onClick={() => seekVideo(pageId, line.t)}
                  className="-mx-1.5 flex cursor-pointer items-baseline rounded-md px-1.5 py-[3px] hover:bg-muted"
                >
                  <VideoTime pageId={pageId} seconds={line.t} />
                  <span>
                    <Marked text={line.text} words={words} />
                    {translated?.[index] ? (
                      <span
                        data-video-translation=""
                        className="mt-0.5 block text-[12px] text-muted-foreground"
                      >
                        {translated[index]}
                      </span>
                    ) : null}
                  </span>
                </div>
              )
            })}
          </section>
        ))}
      </div>
      {!following && hits.length === 0 && current >= 0 ? (
        <div className="pointer-events-none sticky bottom-2 flex justify-center">
          <button
            type="button"
            data-video-back-to-now=""
            onClick={() => setByHand(false)}
            className="pointer-events-auto rounded-full border border-border bg-popover px-2.5 py-0.5 text-[12px] text-popover-foreground shadow-sm hover:bg-accent hover:text-accent-foreground"
          >
            {t('fleet.video.backToNow', 'Back to now')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
