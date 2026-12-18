// Forca fork: the video panel's Transcript tab (fleet/plans/youtube.md, step 1 and "Transcript as
// an article"). Captions read as paragraphs under the chapters; the sentence being said is tinted
// and kept in view until the person scrolls away ("Back to now" returns). Key points and notes
// are marked and a thin map beside it shows them over the whole video; chips narrow the list to
// them. "Follow" shows the sentence being said big, like song lyrics. Selected words can be
// saved as a note, copied as a quote or asked about. Search marks matches and steps through them;
// "Find a moment" (⌘Enter) asks the model instead and shows the moments that answer (step 3).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { VideoChapter } from '../../../../shared/fleet/video/video-time'
import type { VideoLine, VideoPoint } from '../../../../shared/fleet/video/video-summary'
import { keySentences, searchSentences, sentenceAt, toArticle, toSentences } from './video-article'
import type { VideoNote } from './video-export'
import { useVideoLayout } from './video-layout'
import { useVideoNotes } from './video-saved'
import { useVideo } from './video-store'
import type { VideoInfo } from './video-transcript'
import { VideoArticle } from './VideoArticle'
import { VideoFollowView } from './VideoFollowView'
import { VideoMoments } from './VideoMoments'
import { VideoSelectionBar } from './VideoSelectionBar'
import {
  MarkedList,
  TranscriptFilters,
  useHeight,
  type TranscriptFilter
} from './VideoTranscriptBits'
import { VideoTranscriptMap, type MapMark } from './VideoTranscriptMap'
import { useVideoSettings } from './video-settings'
import { videoLanguage } from './video-languages'
import { useLineTranslations, useVideoTranslations } from './video-translations'

const NO_NOTES: VideoNote[] = []

export function VideoTranscriptTab({
  pageId,
  info,
  lines,
  chapters,
  points,
  scroller
}: {
  pageId: string
  info: VideoInfo
  lines: VideoLine[]
  chapters: VideoChapter[]
  /** The summary's key points, once there is a summary. */
  points: VideoPoint[]
  scroller: HTMLElement | null
}): React.JSX.Element {
  const t = useTranslate()
  const now = useVideo((s) => s.time[pageId] ?? 0)
  const [query, setQuery] = useState('')
  const [hit, setHit] = useState(0)
  const [byHand, setByHand] = useState(false)
  const [filter, setFilter] = useState<TranscriptFilter>('all')
  const follow = useVideoLayout((s) => s.follow)
  // The question sent to "Find a moment"; while it shows, word search is off.
  const [asked, setAsked] = useState<string | null>(null)
  // Settings › Video can turn the model parts off: then search is words only.
  const ai = useVideoSettings((s) => s.ai)
  const asking = ai ? asked : null
  // Step 5: translated caption lines under each paragraph, filled in around where the video plays.
  const { texts: translated, waiting } = useLineTranslations(pageId, info.videoId, lines, now)
  const language = useVideoSettings((s) => videoLanguage(s.translateTo))
  const notes = useVideoNotes((s) => s.notes[info.videoId] ?? NO_NOTES)

  const sentences = useMemo(() => toSentences(lines), [lines])
  const article = useMemo(
    () => toArticle(sentences, chapters, lines.length),
    [sentences, chapters, lines.length]
  )
  const keys = useMemo(() => keySentences(sentences, points), [sentences, points])
  const noted = useMemo(
    () => new Set(notes.map((note) => sentenceAt(sentences, note.t)).filter((at) => at >= 0)),
    [notes, sentences]
  )
  const hits = useMemo(
    () => (asking ? [] : searchSentences(sentences, query)),
    [asking, sentences, query]
  )
  const words = useMemo(
    () => (asking ? [] : query.toLowerCase().split(/\s+/).filter(Boolean)),
    [asking, query]
  )
  const current = sentenceAt(sentences, now)
  const searching = hits.length > 0
  const showFollow = follow && !searching && !asking && filter === 'all'
  const following = !byHand && !searching && !showFollow && filter === 'all'
  const listRef = useRef<HTMLDivElement>(null)
  const [list, setList] = useState<HTMLDivElement | null>(null)
  const [header, setHeader] = useState<HTMLDivElement | null>(null)
  const ownScroll = useRef(0)
  const scrollerHeight = useHeight(scroller)
  const headerHeight = useHeight(header)
  const room = Math.max(0, scrollerHeight - headerHeight - 24)
  const duration = info.lengthSeconds || (sentences.at(-1)?.end ?? 0)

  const scrollToSentence = useCallback(
    (index: number): void => {
      const node = listRef.current?.querySelector<HTMLElement>(`[data-video-sentence="${index}"]`)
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

  // After the person scrolls, the list stays where they put it until they jump somewhere or
  // press "Back to now"; it never pulls them back by itself.
  const holdByHand = useCallback((): void => setByHand(true), [])

  // Only a new sentence or a new follow state moves the list.
  useEffect(() => {
    if (following && current >= 0) {
      scrollToSentence(current)
    }
  }, [current, following, scrollToSentence])

  useEffect(() => {
    if (hits.length > 0) {
      scrollToSentence(hits[Math.min(hit, hits.length - 1)] ?? 0)
    }
  }, [hits, hit, scrollToSentence])

  useEffect(() => {
    if (!scroller) {
      return
    }
    // Wheel and touch mean a person scrolled; our own smooth scroll does not count.
    const onHand = (): void => {
      if (Date.now() - ownScroll.current > 400) {
        holdByHand()
      }
    }
    scroller.addEventListener('wheel', onHand, { passive: true })
    scroller.addEventListener('touchmove', onHand, { passive: true })
    return () => {
      scroller.removeEventListener('wheel', onHand)
      scroller.removeEventListener('touchmove', onHand)
    }
  }, [scroller, holdByHand])

  const marks = useMemo((): MapMark[] => {
    const out: MapMark[] = []
    for (const point of keys.values()) {
      out.push({ t: point.t, kind: 'key' })
    }
    for (const note of notes) {
      out.push({ t: note.t, kind: 'note' })
    }
    for (const index of hits) {
      const sentence = sentences[index]
      if (sentence) {
        out.push({ t: sentence.t, kind: 'hit' })
      }
    }
    return out
  }, [keys, notes, hits, sentences])

  const marked = useMemo(() => {
    const said = (seconds: number): string | null =>
      sentences[sentenceAt(sentences, seconds)]?.text ?? null
    if (filter === 'key') {
      return [...keys.entries()]
        .sort(([a], [b]) => a - b)
        .map(([index, point]) => ({
          t: sentences[index]?.t ?? point.t,
          label: point.text,
          said: sentences[index]?.text ?? null,
          kind: 'key' as const
        }))
    }
    return [...notes]
      .sort((a, b) => a.t - b.t)
      .map((note) => ({ t: note.t, label: note.text, said: said(note.t), kind: 'note' as const }))
  }, [filter, keys, notes, sentences])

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

  const pickOnMap = (seconds: number): void => {
    setFilter('all')
    holdByHand()
    scrollToSentence(Math.max(0, sentenceAt(sentences, seconds)))
  }

  return (
    <div className="text-[13px] leading-snug">
      <div
        ref={setHeader}
        className="sticky top-0 z-10 -mx-3 -mt-2.5 mb-1 bg-background px-3 pt-2.5 pb-1.5"
      >
        <label className="flex items-center gap-1.5 rounded-md border border-input px-2 py-1 text-muted-foreground focus-within:border-ring">
          <Search className="size-3.5 shrink-0" aria-hidden />
          <input
            data-video-search=""
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setHit(0)
              setAsked(null)
              setFilter('all')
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
              className="inline-flex shrink-0 items-center rounded px-1 text-[11px] text-foreground hover:bg-accent hover:text-accent-foreground"
            >
              {hits.length === 0
                ? t('fleet.video.findMomentShort', 'Find a moment')
                : t('fleet.video.findMomentShorter', 'Find')}
            </button>
          ) : null}
        </label>
        {!asking && !query ? (
          <TranscriptFilters
            filter={filter}
            keyCount={keys.size}
            noteCount={notes.length}
            onFilter={setFilter}
          />
        ) : null}
        {waiting && language ? (
          <button
            type="button"
            data-video-translate-start=""
            onClick={() => useVideoTranslations.getState().allow(info.videoId)}
            className="mt-1 text-[11.5px] text-muted-foreground underline decoration-muted-foreground/50 underline-offset-2 hover:text-foreground"
          >
            {t('fleet.video.translateStart', 'Translate into {{language}}', {
              language: language.native
            })}
          </button>
        ) : translated && language ? (
          <p data-video-translation-note="" className="m-0 mt-1 text-[11px] text-muted-foreground">
            {t('fleet.video.translatedNote', 'Translated into {{language}}', {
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
      <div className="flex gap-3">
        {showFollow ? null : (
          <VideoTranscriptMap
            duration={duration}
            now={now}
            marks={marks}
            top={headerHeight + 6}
            height={room}
            onPick={pickOnMap}
          />
        )}
        <div
          ref={(node) => {
            listRef.current = node
            setList(node)
          }}
          // A jump from the text (a sentence, a time, a marked moment) follows the video again.
          onClickCapture={(event) => {
            const target = event.target instanceof Element ? event.target : null
            const jump = target?.closest(
              '[data-video-sentence],[data-video-time],[data-video-marked]'
            )
            if (jump && window.getSelection()?.isCollapsed !== false) {
              setByHand(false)
            }
          }}
          className="relative min-w-0 flex-1"
        >
          {showFollow ? (
            <VideoFollowView
              pageId={pageId}
              sentences={sentences}
              current={current}
              height={room}
            />
          ) : filter !== 'all' ? (
            <MarkedList pageId={pageId} items={marked} />
          ) : (
            <VideoArticle
              pageId={pageId}
              sentences={sentences}
              article={article}
              current={current}
              keys={keys}
              noted={noted}
              words={words}
              translated={translated}
            />
          )}
        </div>
      </div>
      {showFollow ? null : (
        <VideoSelectionBar pageId={pageId} info={info} sentences={sentences} list={list} />
      )}
      {!following && !showFollow && filter === 'all' && hits.length === 0 && current >= 0 ? (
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
