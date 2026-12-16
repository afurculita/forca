// Forca fork: the wiki parts of the reading view (fleet/plans/wikipedia.md, step 1). The infobox as
// an "At a glance" card, hatnotes as one quiet line, footnote marks and "citation needed" tags in
// the text, and a peek card for article links and footnotes. All of it is the page's own text.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslate } from '@/i18n/use-translate'
import type { LinkedRun, ReadingArticle } from './reading-article'
import { useReadingLook } from './reading-look'
import { useReadingPrefs } from './reading-prefs'
import { READING_SANS, readingThemeVars } from './reading-theme'
import { CLAIM_MIN_CHARS, lastSentence } from '../../../../shared/fleet/reading/reading-claim'
import { startClaimCheck } from './reading-claim-client'
import type { ReadingWiki, WikiLinkKind, WikiNote } from './reading-wiki-data'
import { LEAD_SECTION, wikiSections, type WikiSection } from './reading-wiki-sections'
import { ReadingWikiContext, type WikiLinks, type WikiPeekTarget } from './reading-wiki-context'
import { peekWikiArticle, type WikiPeek } from './reading-wiki-peek'
import { WikiSimplerBox, WikiSimplerButton } from './ReadingWikiSimpler'
import { ReadingWikiLanguages } from './ReadingWikiLanguages'
import type { OnLink } from './ReadingLinkedText'
import './reading-wiki.css'
import './reading-claim.css'

const NO_SECTIONS: ReadonlyMap<string, WikiSection> = new Map()
const NO_NOTES: ReadonlyMap<string, WikiNote> = new Map()
const OPEN_DELAY_MS = 350
const CLOSE_DELAY_MS = 220
const CARD_WIDTH = 340
/** A long infobox shows this many rows until "Show all". */
const FIRST_ROWS = 8

/** Hatnotes and the infobox, under the title. */
export function ReadingWikiTop({
  wiki,
  onLink
}: {
  wiki: ReadingWiki
  onLink: OnLink
}): React.JSX.Element | null {
  const t = useTranslate()
  const [all, setAll] = useState(false)
  const links = useContext(ReadingWikiContext)
  const facts = wiki.facts
  const lead = links?.sections.has(LEAD_SECTION) === true
  const langs = wiki.langs.length > 0
  if (wiki.hatnotes.length === 0 && !facts && !lead && !wiki.simpleUrl && !langs) {
    return null
  }
  return (
    <div data-reading-wiki-top="">
      {lead || wiki.simpleUrl || langs ? (
        <div data-reading-wiki-tools="">
          <WikiSimplerButton sectionId={LEAD_SECTION} />
          {wiki.simpleUrl ? (
            <a
              href={wiki.simpleUrl}
              data-reading-simple-english=""
              onClick={(event) => {
                event.preventDefault()
                onLink(wiki.simpleUrl)
              }}
            >
              {t('fleet.reading.wiki.simpleEnglish', 'Simple English article')}
            </a>
          ) : null}
          <ReadingWikiLanguages langs={wiki.langs} onLink={onLink} />
        </div>
      ) : null}
      <WikiSimplerBox sectionId={LEAD_SECTION} />
      {wiki.hatnotes.length > 0 ? <p data-reading-hatnote="">{wiki.hatnotes.join(' · ')}</p> : null}
      {facts ? (
        <section
          data-reading-wiki-facts=""
          aria-label={t('fleet.reading.atAGlance', 'At a glance')}
        >
          {facts.image ? (
            <figure data-reading-wiki-image="">
              <img src={facts.image} alt={facts.caption} loading="lazy" />
              {facts.caption ? <figcaption>{facts.caption}</figcaption> : null}
            </figure>
          ) : null}
          {facts.rows.length > 0 ? (
            <>
              <div data-reading-part-label="">{t('fleet.reading.atAGlance', 'At a glance')}</div>
              <dl>
                {(all ? facts.rows : facts.rows.slice(0, FIRST_ROWS)).map((row, index) =>
                  row.kind === 'head' ? (
                    // oxlint-disable-next-line react-doctor/no-array-index-as-key -- rows are positional and never reorder.
                    <dt key={index} data-reading-wiki-group="">
                      {row.label}
                    </dt>
                  ) : (
                    // oxlint-disable-next-line react-doctor/no-array-index-as-key -- rows are positional and never reorder.
                    <div key={index} data-reading-wiki-row="">
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  )
                )}
              </dl>
              {!all && facts.rows.length > FIRST_ROWS ? (
                <button type="button" data-reading-wiki-more="" onClick={() => setAll(true)}>
                  {t('fleet.reading.wiki.allFacts', 'Show all {{count}}', {
                    count: facts.rows.filter((row) => row.kind === 'row').length
                  })}
                </button>
              ) : null}
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}

/** A link in a wiki article that is not a plain link: an article (with a peek), a note or a tag. */
export function WikiRun({
  run,
  kind,
  className,
  onLink
}: {
  run: LinkedRun
  kind: Exclude<WikiLinkKind, { kind: 'other' }>
  className: string
  onLink: OnLink
}): React.JSX.Element {
  const t = useTranslate()
  const links = useContext(ReadingWikiContext)
  if (kind.kind === 'citation-needed') {
    return (
      <sup data-reading-citation-needed="">
        {t('fleet.reading.wiki.citationNeeded', 'citation needed')}
      </sup>
    )
  }
  if (kind.kind === 'note') {
    const note = links?.notes.get(kind.label)
    const target: WikiPeekTarget | null = note
      ? { kind: 'note', label: kind.label, text: note.text, urls: note.urls }
      : null
    return (
      <sup data-reading-note="">
        <button
          type="button"
          aria-label={t('fleet.reading.wiki.note', 'Note {{label}}', { label: kind.label })}
          onMouseEnter={(event) => links?.hover(target, event.currentTarget)}
          onMouseLeave={() => links?.hover(null, null)}
          onFocus={(event) => links?.hover(target, event.currentTarget)}
          onBlur={() => links?.hover(null, null)}
          onClick={(event) => target && links?.show(target, event.currentTarget)}
        >
          {kind.label}
        </button>
      </sup>
    )
  }
  const target: WikiPeekTarget = { kind: 'article', title: kind.title, href: kind.href }
  return (
    <a
      href={kind.href}
      className={className}
      data-reading-wiki-link=""
      onMouseEnter={(event) => links?.hover(target, event.currentTarget)}
      onMouseLeave={() => links?.hover(null, null)}
      onFocus={(event) => links?.hover(target, event.currentTarget)}
      onBlur={() => links?.hover(null, null)}
      onClick={(event) => {
        event.preventDefault()
        links?.hover(null, null)
        onLink(kind.href)
      }}
    >
      {run.text}
    </a>
  )
}

type Shown = {
  target: WikiPeekTarget
  /** The link's box on screen when the peek opened. */
  box: { top: number; bottom: number; left: number }
  peek: WikiPeek | null | 'loading'
  /** For a footnote: the sentence it backs, which "Does the source say this?" checks. */
  claim: string
}

/** The sentence just before a footnote mark, without the marks inside it. */
function claimBeforeMark(mark: HTMLElement): string {
  const block = mark.closest('[data-reading-block]')
  if (!block) {
    return ''
  }
  const range = document.createRange()
  range.setStart(block, 0)
  range.setEndBefore(mark.closest('sup') ?? mark)
  const part = range.cloneContents()
  for (const sup of Array.from(part.querySelectorAll('sup'))) {
    sup.remove()
  }
  return lastSentence(part.textContent ?? '')
}

/** Gives the text inside it wiki links and draws their peek card. Off a wiki page it adds nothing. */
export function ReadingWikiLinks({
  pageId,
  article,
  onLink,
  children
}: {
  pageId: string
  article: ReadingArticle
  onLink: OnLink
  children: React.ReactNode
}): React.JSX.Element {
  const wiki = article.wiki
  const pageUrl = article.url
  const [shown, setShown] = useState<Shown | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const wanted = useRef<WikiPeekTarget | null>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  // The card sits by the link it opened from; when the text scrolls, it goes.
  const isOpen = shown !== null
  useEffect(() => {
    if (!isOpen) {
      return
    }
    const close = (): void => setShown(null)
    window.addEventListener('scroll', close, true)
    return () => window.removeEventListener('scroll', close, true)
  }, [isOpen])

  const open = useCallback(
    (target: WikiPeekTarget, anchor: HTMLElement) => {
      const rect = anchor.getBoundingClientRect()
      const box = { top: rect.top, bottom: rect.bottom, left: rect.left }
      if (target.kind === 'note') {
        setShown({ target, box, peek: null, claim: claimBeforeMark(anchor) })
        return
      }
      setShown({ target, box, peek: 'loading', claim: '' })
      void peekWikiArticle(pageId, target.href, target.title).then((peek) => {
        if (wanted.current === target) {
          setShown((now) => (now && now.target === target ? { ...now, peek } : now))
        }
      })
    },
    [pageId]
  )

  const hover = useCallback(
    (target: WikiPeekTarget | null, anchor: HTMLElement | null) => {
      clearTimeout(timer.current)
      wanted.current = target
      if (!target || !anchor) {
        timer.current = setTimeout(() => setShown(null), CLOSE_DELAY_MS)
        return
      }
      // Settings › Reading view › Wiki link previews off: hovering shows nothing.
      if (!useReadingPrefs.getState().wikiPeeks) {
        return
      }
      timer.current = setTimeout(() => open(target, anchor), OPEN_DELAY_MS)
    },
    [open]
  )
  const show = useCallback(
    (target: WikiPeekTarget, anchor: HTMLElement) => {
      clearTimeout(timer.current)
      wanted.current = target
      open(target, anchor)
    },
    [open]
  )

  const keep = useCallback(() => clearTimeout(timer.current), [])
  const notes = wiki?.notes
  const { blocks, title, lang } = article
  const sections = useMemo(() => (notes ? wikiSections(blocks) : NO_SECTIONS), [notes, blocks])
  const value = useMemo<WikiLinks>(
    () => ({
      pageId,
      article: { url: pageUrl, title, lang },
      sections,
      pageUrl,
      notes: notes ?? NO_NOTES,
      hover,
      show
    }),
    [pageId, pageUrl, title, lang, sections, notes, hover, show]
  )
  // Off a wiki page nothing is added.
  if (!notes) {
    return <>{children}</>
  }
  return (
    <ReadingWikiContext.Provider value={value}>
      {children}
      {shown ? (
        <WikiPeekCard
          shown={shown}
          onEnter={keep}
          onLeave={() => hover(null, null)}
          onLink={(href) => {
            setShown(null)
            onLink(href)
          }}
          onCheck={(urls, claim) => {
            setShown(null)
            startClaimCheck({
              host: 'reading',
              pageId,
              claim,
              at: { x: shown.box.left, y: shown.box.bottom },
              open: onLink,
              sourceUrls: urls
            })
          }}
        />
      ) : null}
    </ReadingWikiContext.Provider>
  )
}

function WikiPeekCard({
  shown,
  onEnter,
  onLeave,
  onLink,
  onCheck
}: {
  shown: Shown
  onEnter: () => void
  onLeave: () => void
  onLink: OnLink
  onCheck: (urls: string[], claim: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const theme = useReadingLook((s) => s.look.theme)
  const { target, box, peek } = shown
  // Below the link when there is room, else above it; always inside the window.
  const below = box.bottom + 260 < window.innerHeight
  const left = Math.max(8, Math.min(box.left - 16, window.innerWidth - CARD_WIDTH - 8))
  const style: React.CSSProperties = {
    position: 'fixed',
    left,
    width: CARD_WIDTH,
    zIndex: 60,
    fontFamily: READING_SANS,
    ...(below ? { top: box.bottom + 8 } : { bottom: window.innerHeight - box.top + 8 }),
    ...readingThemeVars(theme)
  }
  let body: React.ReactNode
  if (target.kind === 'note') {
    body = (
      <>
        <div data-reading-part-label="">
          {t('fleet.reading.wiki.note', 'Note {{label}}', { label: target.label })}
        </div>
        <p data-reading-peek-text="">{target.text}</p>
        {target.urls.length > 0 && shown.claim.length >= CLAIM_MIN_CHARS ? (
          <button
            type="button"
            data-reading-peek-check=""
            data-reading-claim-link=""
            onClick={() => onCheck(target.urls, shown.claim)}
          >
            {t('fleet.reading.claim.sourceTitle', 'Does the source say this?')}
          </button>
        ) : null}
      </>
    )
  } else if (peek === 'loading') {
    body = <p data-reading-peek-wait="">{target.title}</p>
  } else if (!peek) {
    body = (
      <p data-reading-peek-wait="">
        {t('fleet.reading.wiki.noPeek', 'No preview for {{title}}', { title: target.title })}
      </p>
    )
  } else {
    body = (
      <button type="button" data-reading-peek-open="" onClick={() => onLink(target.href)}>
        {peek.image ? <img src={peek.image} alt="" loading="lazy" /> : null}
        <span data-reading-peek-title="">{peek.title}</span>
        {peek.description ? <span data-reading-peek-description="">{peek.description}</span> : null}
        <span data-reading-peek-text="">{peek.extract}</span>
      </button>
    )
  }
  return createPortal(
    <div
      role="tooltip"
      data-reading-peek={target.kind}
      style={style}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {body}
    </div>,
    document.body
  )
}
