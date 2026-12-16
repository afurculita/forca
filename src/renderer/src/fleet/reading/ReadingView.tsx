// Forca fork: the reading view over a browser pane (fleet/plans/reading-mode.md, step 1). The page
// stays loaded under it, so leaving is instant and keeps the page's state.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { ReadingArticle } from './reading-article'
import { closeReading, followReadingLink, registerReadingView } from './reading-actions'
import { READING_WIDTHS, useReadingLook } from './reading-look'
import { minutesLeft, pageScrollForView, readingProgress, viewBlockForPage } from './reading-math'
import { READING_FONTS, READING_SANS, readingThemeVars } from './reading-theme'
import { ReadingBlockView, ReadingHeader } from './ReadingBlocks'
import { ReadingLookMenu } from './ReadingLookMenu'

/** The line, in px below the view's top edge, that counts as "being read". */
const READ_LINE = 32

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

function blockOffsets(scroller: HTMLElement, article: ReadingArticle): number[] {
  return article.blocks.map((block) => {
    const node = scroller.querySelector<HTMLElement>(`[data-reading-block="${block.id}"]`)
    return node ? node.offsetTop : Number.POSITIVE_INFINITY
  })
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
    scroller.scrollTop = index < 0 ? 0 : Math.max(0, (offsets[index] ?? 0) - READ_LINE)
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
      data-reading-theme={look.theme}
      className="flex flex-col"
      onKeyDown={(event) => {
        const inside = event.target instanceof Node && event.currentTarget.contains(event.target)
        if (event.key === 'Escape' && inside && !event.defaultPrevented) {
          event.preventDefault()
          closeReading(pageId)
        }
      }}
    >
      <div className="absolute top-2 right-3 z-10">
        <ReadingLookMenu onClosed={focusView} />
      </div>
      <div
        ref={scrollerRef}
        tabIndex={-1}
        onScroll={measureProgress}
        className="scrollbar-sleek relative min-h-0 flex-1 overflow-y-auto outline-none"
      >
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
          <ReadingHeader article={article} />
          {article.blocks.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} />
          ))}
        </article>
      </div>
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
