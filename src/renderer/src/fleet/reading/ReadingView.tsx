// Forca fork: the reading view over a browser pane (fleet/plans/reading-mode.md, steps 1 to 3). The
// page stays loaded under it, so leaving is instant and keeps the page's state. The agent's layout
// plan comes later and is applied without moving the line being read.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { ReadingShape } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle } from './reading-article'
import { followReadingLink, leaveReading, registerReadingView } from './reading-actions'
import { watchReadingSelection } from './reading-context-text'
import {
  blockTopIn,
  readAnchor,
  restoreAnchor,
  revealBlock,
  type ReadingAnchor
} from './reading-anchor'
import { arrangeReading, shapeToShow } from './reading-arrange'
import { registerReadingAnchor } from './reading-plan-client'
import { pickReadingSiteShape } from './reading-site-memory'
import { readingSiteKey } from './reading-sites'
import { useReading } from './reading-store'
import { READING_WIDTHS, useReadingLook } from './reading-look'
import {
  READ_LINE_PX,
  minutesLeft,
  pageScrollForView,
  readingProgress,
  viewBlockForPage
} from './reading-math'
import { arrangeThread, threadPath } from './reading-thread'
import { READING_FONTS, READING_SANS, readingThemeVars } from './reading-theme'
import { ReadingHeader } from './ReadingBlocks'
import { ReadingLookMenu } from './ReadingLookMenu'
import { ReadingBody, ReadingOutline } from './ReadingPlanParts'
import { ReadingThreadBody } from './ReadingThread'
import { ReadingWikiLinks, ReadingWikiTop } from './ReadingWiki'
import { ReadingWikiNext } from './ReadingWikiNext'
import { ReadingWikiQuiz } from './ReadingWikiQuiz'
import { ReadingWikiCover } from './ReadingWikiCover'
import { ReadingClaimCard } from './ReadingClaimCard'
import { ReadingImagesButton, ReadingLightbox } from './ReadingLightbox'
import { registerReadingJump } from './reading-jump'
import './reading-shape.css'
import './reading-thread.css'

/** The line, in px below the view's top edge, that counts as "being read". */
const READ_LINE = READ_LINE_PX

/** Space the browser toolbar takes at the top of the pane: the view starts under it. */
function useToolbarOffset(groupId: string, pageId: string): number {
  const [offset, setOffset] = useState(0)
  useLayoutEffect(() => {
    const body = document.querySelector<HTMLElement>(
      `[data-tab-group-body-id="${CSS.escape(groupId)}"]`
    )
    const measure = (): void => {
      const outer = body?.getBoundingClientRect()
      const page = webviewRegistry.get(pageId)?.getBoundingClientRect()
      if (outer && page && page.height > 0) {
        setOffset(Math.max(0, Math.round(page.top - outer.top)))
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (body) {
      observer.observe(body)
    }
    return () => observer.disconnect()
  }, [groupId, pageId])
  return offset
}

/** Where each block starts in the view; Infinity for blocks the layout hid or folded away. */
function blockOffsets(scroller: HTMLElement, article: ReadingArticle): number[] {
  return article.blocks.map((block) => blockTopIn(scroller, block.id))
}

export function ReadingView({
  groupId,
  pageId,
  article
}: {
  groupId: string
  pageId: string
  article: ReadingArticle
}): React.JSX.Element {
  const t = useTranslate()
  const look = useReadingLook((s) => s.look)
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const [progress, setProgress] = useState(0)
  const offset = useToolbarOffset(groupId, pageId)
  const anchor = tabGroupBodyAnchorName(groupId)
  const frame = useMemo<React.CSSProperties>(
    () => ({
      position: 'absolute',
      positionAnchor: anchor,
      top: `calc(anchor(${anchor} top) + ${offset}px)`,
      left: `anchor(${anchor} left)`,
      width: `anchor-size(${anchor} width)`,
      height: `calc(anchor-size(${anchor} height) - ${offset}px)`,
      zIndex: 30,
      ...readingThemeVars(look.theme)
    }),
    [anchor, offset, look.theme]
  )
  const tops = useMemo(() => article.blocks.map((block) => block.top), [article])
  const shown = useReading((s) => s.plans[pageId])
  const shownAs = useReading((s) => s.shownAs[pageId])
  const plan = shown?.plan ?? null
  const shape = shapeToShow(plan, shownAs, article)
  // A discussion read by a site adapter shows as a comment tree; other shapes list its comments.
  const tree = article.thread !== undefined && (shape === 'thread' || shape === 'plain')
  const arrangement = useMemo(() => arrangeReading(article, plan, shape), [article, plan, shape])
  const threadArrangement = useMemo(
    () => (tree ? arrangeThread(article, plan, shape) : null),
    [tree, article, plan, shape]
  )
  // The comment the page was showing opens its branch, so the view can start there.
  const reveal = useMemo(
    () => threadPath(article.blocks, article.blocks[viewBlockForPage(tops, article.scrollY)]?.id),
    [article, tops]
  )
  const pageOrder = useMemo(() => article.blocks.map((block) => block.id), [article])
  const anchorRef = useRef<ReadingAnchor | null>(null)

  const measureProgress = useCallback(() => {
    const scroller = scrollerRef.current
    if (scroller) {
      setProgress(readingProgress(scroller.scrollTop, scroller.scrollHeight, scroller.clientHeight))
    }
  }, [])

  // Open at the block the page was showing, and take the keys so Esc and ⌥R work at once.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) {
      return
    }
    const index = viewBlockForPage(tops, article.scrollY)
    const offsets = blockOffsets(scroller, article)
    const at = offsets[index] ?? 0
    scroller.scrollTop = index < 0 || !Number.isFinite(at) ? 0 : Math.max(0, at - READ_LINE)
    scroller.focus({ preventScroll: true })
    measureProgress()
  }, [article, tops, measureProgress])

  useEffect(
    () =>
      registerReadingView(pageId, () => {
        const scroller = scrollerRef.current
        return scroller
          ? pageScrollForView(tops, blockOffsets(scroller, article), scroller.scrollTop, READ_LINE)
          : null
      }),
    [pageId, tops, article]
  )

  // Before the layout changes (plan arrives, "Show as"), note the block at the top of the screen;
  // after, put it back at the same offset, so the line being read does not jump.
  const keepAnchor = useCallback(() => {
    const scroller = scrollerRef.current
    anchorRef.current = scroller ? readAnchor(scroller) : null
  }, [])
  useEffect(() => registerReadingAnchor(pageId, keepAnchor), [pageId, keepAnchor])
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    const anchor = anchorRef.current
    anchorRef.current = null
    if (scroller && anchor) {
      restoreAnchor(scroller, anchor, pageOrder)
    }
    measureProgress()
  }, [arrangement, threadArrangement, pageOrder, measureProgress])

  // A "Show as" pick is kept for the page's site; "Auto" (null) clears it.
  const onShape = useCallback(
    (next: ReadingShape | null) => {
      keepAnchor()
      useReading.getState().setShownAs(pageId, next)
      pickReadingSiteShape(article.url, next)
    },
    [pageId, keepAnchor, article.url]
  )
  const site = useMemo(() => readingSiteKey(article.url), [article.url])
  const onJump = useCallback((blockId: string) => {
    const scroller = scrollerRef.current
    if (scroller && blockId) {
      revealBlock(scroller, blockId, READ_LINE)
    }
  }, [])

  // Text selected here is what ✦ Ask asks about (reading-context-text.ts).
  useEffect(watchReadingSelection, [])
  // Section links in ✦ Ask answers scroll this view (reading-jump.ts).
  useEffect(() => registerReadingJump(pageId, onJump), [pageId, onJump])

  // The look changes the text's length; keep the progress honest.
  useEffect(() => {
    measureProgress()
  }, [look, measureProgress])

  const focusView = useCallback(() => scrollerRef.current?.focus({ preventScroll: true }), [])
  const onLink = useCallback((href: string) => followReadingLink(pageId, href), [pageId])
  const left = minutesLeft(article.words, progress)
  const percent = Math.round(progress * 100)
  return (
    <div
      style={frame}
      data-reading-view=""
      data-reading-page={pageId}
      data-reading-theme={look.theme}
      data-reading-shape={shape}
      data-reading-planned={plan ? '' : undefined}
      className="flex flex-col"
      onKeyDown={(event) => {
        const inside = event.target instanceof Node && event.currentTarget.contains(event.target)
        if (event.key === 'Escape' && inside && !event.defaultPrevented) {
          event.preventDefault()
          leaveReading(pageId)
        }
      }}
    >
      <div className="absolute top-2 right-3 z-10 flex items-center gap-1">
        <ReadingImagesButton pageId={pageId} article={article} />
        <ReadingLookMenu
          onClosed={focusView}
          shape={shape}
          picked={shownAs ?? null}
          onShape={onShape}
          site={site}
          wiki={article.wiki !== undefined}
        />
      </div>
      <div
        ref={scrollerRef}
        tabIndex={-1}
        data-reading-scroller=""
        onScroll={measureProgress}
        className="scrollbar-sleek relative min-h-0 flex-1 overflow-y-auto outline-none"
      >
        <ReadingWikiLinks pageId={pageId} article={article} onLink={onLink}>
          <article
            lang={article.lang || undefined}
            dir={article.dir}
            className="mx-auto px-6 pt-14 pb-28"
            style={{
              maxWidth: `calc(${READING_WIDTHS[look.width]} + 3rem)`,
              fontFamily: READING_FONTS[look.font],
              fontSize: `${look.size}px`,
              lineHeight: 1.7
            }}
          >
            <div data-reading-rail="">
              <ReadingOutline
                items={arrangement.outline}
                pinned={arrangement.outlinePinned}
                onJump={onJump}
                late={shown?.late === true}
                placement="rail"
              />
            </div>
            {threadArrangement ? (
              <ReadingThreadBody
                article={article}
                arrangement={threadArrangement}
                reveal={reveal}
                onLink={onLink}
                onJump={onJump}
                late={shown?.late === true}
              />
            ) : (
              <>
                <ReadingHeader article={article} />
                {article.wiki ? (
                  <ReadingWikiCover pageId={pageId} article={article} onLink={onLink} />
                ) : null}
                {article.wiki ? <ReadingWikiTop wiki={article.wiki} onLink={onLink} /> : null}
                <ReadingBody
                  arrangement={arrangement}
                  onLink={onLink}
                  onJump={onJump}
                  late={shown?.late === true}
                />
                {article.wiki ? (
                  <ReadingWikiQuiz pageId={pageId} article={article} onJump={onJump} />
                ) : null}
                {article.wiki ? (
                  <ReadingWikiNext pageId={pageId} article={article} onLink={onLink} />
                ) : null}
              </>
            )}
          </article>
        </ReadingWikiLinks>
      </div>
      <ReadingClaimCard host="reading" pageId={pageId} />
      <ReadingLightbox pageId={pageId} article={article} onLink={onLink} />
      <div
        data-reading-progress=""
        className="pointer-events-none absolute right-4 bottom-2.5 text-[11px] text-[color:var(--rd-muted)] tabular-nums"
        style={{ fontFamily: READING_SANS }}
      >
        {left > 0
          ? t('fleet.reading.progress', '{{percent}}% · {{minutes}} min left', {
              percent,
              minutes: left
            })
          : t('fleet.reading.done', '{{percent}}%', { percent })}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[color:var(--rd-rule)]">
        <div
          className="h-full bg-[color:var(--rd-muted)] transition-[width] duration-150"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
