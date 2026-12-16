// Forca fork: the post at the top of a discussion page in the reading view
// (fleet/plans/reading-mode.md, "Threads built"): title, who posted it, when and its score, the post
// text if any, and for a link post a quiet "Read the article" button that opens it in this tab.
import { ArrowUpRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { siteLabel, type ReadingArticle, type ReadingBlock } from './reading-article'
import { READING_SANS } from './reading-theme'
import { ReadingBlockView } from './ReadingBlocks'
import type { OnLink } from './ReadingLinkedText'

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function ReadingThreadPost({
  article,
  blocks,
  onLink
}: {
  article: ReadingArticle
  /** The post's own text. */
  blocks: ReadingBlock[]
  onLink: OnLink
}): React.JSX.Element {
  const t = useTranslate()
  const thread = article.thread
  const site = siteLabel(article)
  const meta = [
    article.byline,
    thread?.age ?? '',
    thread && thread.score !== null
      ? t('fleet.reading.thread.points', '{{count}} points', {
          count: thread.score,
          defaultValue_one: '{{count}} point'
        })
      : '',
    thread
      ? t('fleet.reading.thread.comments', '{{count}} comments', {
          count: thread.count,
          defaultValue_one: '{{count}} comment'
        })
      : ''
  ].filter(Boolean)
  const link = thread?.linkUrl ?? ''
  return (
    <header data-reading-header="" data-thread-post="">
      {site ? (
        <div data-thread-site="" style={{ fontFamily: READING_SANS }}>
          {site}
        </div>
      ) : null}
      <h1 className="text-[1.75em] leading-[1.18] font-semibold tracking-[-0.01em] text-balance">
        {article.title}
      </h1>
      <div data-thread-post-meta="" style={{ fontFamily: READING_SANS }}>
        {meta.join(' · ')}
      </div>
      {blocks.length > 0 ? (
        <div data-thread-post-text="">
          {blocks.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} />
          ))}
        </div>
      ) : null}
      {link ? (
        <a
          href={link}
          data-thread-article=""
          style={{ fontFamily: READING_SANS }}
          onClick={(event) => {
            event.preventDefault()
            onLink(link)
          }}
        >
          {t('fleet.reading.thread.readArticle', 'Read the article')}
          <span data-thread-host="">{hostOf(link)}</span>
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      ) : null}
    </header>
  )
}
