// Forca fork: "Read next" at the end of a wiki article (fleet/plans/wikipedia.md, step 5). Three
// related articles as cards, asked from the page's wiki only when the reader nears the end, and only
// while the Settings switch is on.
import { useEffect, useRef, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingArticle } from './reading-article'
import { useReadingPrefs } from './reading-prefs'
import { wikiReadNext, type WikiNext } from './reading-wiki-next'
import type { OnLink } from './ReadingLinkedText'

export function ReadingWikiNext({
  pageId,
  article,
  onLink
}: {
  pageId: string
  article: ReadingArticle
  onLink: OnLink
}): React.JSX.Element | null {
  const t = useTranslate()
  const on = useReadingPrefs((s) => s.readNext)
  const [items, setItems] = useState<WikiNext[]>([])
  const spot = useRef<HTMLDivElement | null>(null)
  const title = article.wiki?.title || article.title
  const pageUrl = article.url
  useEffect(() => {
    const node = spot.current
    if (!on || !node) {
      return
    }
    let gone = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
          return
        }
        observer.disconnect()
        void wikiReadNext(pageId, title, pageUrl).then((found) => {
          if (!gone) {
            setItems(found)
          }
        })
      },
      { rootMargin: '0px 0px 800px 0px' }
    )
    observer.observe(node)
    return () => {
      gone = true
      observer.disconnect()
    }
  }, [on, pageId, title, pageUrl])
  if (!on) {
    return null
  }
  return (
    <div ref={spot}>
      {items.length > 0 ? (
        <section
          data-reading-wiki-next=""
          aria-label={t('fleet.reading.wiki.readNext', 'Read next')}
        >
          <div data-reading-part-label="">{t('fleet.reading.wiki.readNext', 'Read next')}</div>
          <ul>
            {items.map((item) => (
              <li key={item.href}>
                <button type="button" onClick={() => onLink(item.href)}>
                  {item.peek?.image ? <img src={item.peek.image} alt="" loading="lazy" /> : null}
                  <span data-reading-wiki-next-title="">{item.peek?.title || item.title}</span>
                  {item.peek?.description ? (
                    <span data-reading-wiki-next-description="">{item.peek.description}</span>
                  ) : null}
                  {item.peek?.extract ? (
                    <span data-reading-wiki-next-text="">{item.peek.extract}</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
