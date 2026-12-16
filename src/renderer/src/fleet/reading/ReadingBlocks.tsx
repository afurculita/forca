// Forca fork: the reading view's text, drawn by React from plain blocks (fleet/plans/reading-mode.md,
// steps 1 and 2). No page HTML is ever put into Forca's DOM.
import { useTranslate } from '@/i18n/use-translate'
import {
  publishedLabel,
  siteLabel,
  splitLinkedText,
  type ReadingArticle,
  type ReadingBlock,
  type ReadingLink
} from './reading-article'
import { readMinutes } from './reading-math'
import { READING_MONO, READING_SANS } from './reading-theme'
import { ReadingCopyButton } from './ReadingCopyButton'

type OnLink = (href: string) => void

const LINK_CLASS =
  'text-[color:var(--rd-link)] underline decoration-[color:var(--rd-rule)] decoration-1 underline-offset-[3px] hover:decoration-current'

function LinkedText({
  text,
  links,
  onLink
}: {
  text: string
  links?: ReadingLink[]
  onLink: OnLink
}): React.JSX.Element {
  return (
    <>
      {splitLinkedText(text, links).map((run, index) =>
        run.href ? (
          <a
            // oxlint-disable-next-line react-doctor/no-array-index-as-key -- runs are positional and never reorder.
            key={index}
            href={run.href}
            className={LINK_CLASS}
            onClick={(event) => {
              event.preventDefault()
              if (run.href) {
                onLink(run.href)
              }
            }}
          >
            {run.text}
          </a>
        ) : (
          <span key={index}>{run.text}</span>
        )
      )}
    </>
  )
}

export function ReadingHeader({ article }: { article: ReadingArticle }): React.JSX.Element {
  const t = useTranslate()
  const site = siteLabel(article)
  const meta = [
    article.byline,
    publishedLabel(article.published, article.lang || undefined),
    t('fleet.reading.readTime', '{{minutes}} min read', { minutes: readMinutes(article.words) })
  ].filter(Boolean)
  return (
    <header className="mb-10" data-reading-header="">
      {site ? (
        <div
          className="mb-3 text-[0.72em] tracking-[0.08em] text-[color:var(--rd-muted)] [font-variant-caps:all-small-caps]"
          style={{ fontFamily: READING_SANS }}
        >
          {site}
        </div>
      ) : null}
      <h1 className="text-[1.9em] leading-[1.15] font-semibold tracking-[-0.01em] text-balance">
        {article.title}
      </h1>
      <div
        className="mt-4 text-[0.72em] text-[color:var(--rd-muted)]"
        style={{ fontFamily: READING_SANS }}
      >
        {meta.join(' · ')}
      </div>
    </header>
  )
}

const HEADING_CLASS: Record<number, string> = {
  1: 'text-[1.45em] mt-[1.9em]',
  2: 'text-[1.45em] mt-[1.9em]',
  3: 'text-[1.2em] mt-[1.7em]',
  4: 'text-[1.05em] mt-[1.5em]'
}

export function ReadingBlockView({
  block,
  onLink,
  copyable = false
}: {
  block: ReadingBlock
  onLink: OnLink
  /** Docs shape: code blocks get a copy button. */
  copyable?: boolean
}): React.JSX.Element {
  const data = { 'data-reading-block': block.id }
  switch (block.kind) {
    case 'heading':
      return (
        <h2
          {...data}
          className={`mb-[0.6em] leading-[1.25] font-semibold text-balance ${HEADING_CLASS[block.level ?? 2] ?? HEADING_CLASS[4]}`}
        >
          {block.text}
        </h2>
      )
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul'
      return (
        <List
          {...data}
          className={`my-[1em] ps-[1.4em] ${block.ordered ? 'list-decimal' : 'list-disc'} marker:text-[color:var(--rd-muted)]`}
        >
          {(block.items ?? []).map((item, index) => (
            // oxlint-disable-next-line react-doctor/no-array-index-as-key -- items are positional and never reorder.
            <li key={index} className="my-[0.35em] ps-[0.2em]">
              {item}
            </li>
          ))}
        </List>
      )
    }
    case 'code': {
      const code = (
        <pre
          {...(copyable ? {} : data)}
          className="my-[1.2em] overflow-x-auto rounded-md bg-[color:var(--rd-code-bg)] px-4 py-3 text-[0.8em] leading-[1.55]"
          style={{ fontFamily: READING_MONO }}
        >
          <code>{block.text}</code>
        </pre>
      )
      return copyable ? (
        <div {...data} className="relative">
          {code}
          <ReadingCopyButton text={block.text} />
        </div>
      ) : (
        code
      )
    }
    case 'table':
      return (
        <div {...data} className="my-[1.2em] overflow-x-auto">
          <table
            className="w-full border-collapse text-[0.8em] leading-[1.45]"
            style={{ fontFamily: READING_SANS }}
          >
            <tbody>
              {(block.rows ?? []).map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className={`border-b border-[color:var(--rd-rule)] ${rowIndex === 0 ? 'font-semibold' : ''}`}
                >
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-2 py-1.5 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'figure':
      return (
        <figure {...data} className="my-[1.6em]">
          {block.src ? (
            <img
              src={block.src}
              alt={block.text}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="mx-auto block h-auto max-w-full rounded-sm"
            />
          ) : null}
          {block.text ? (
            <figcaption
              className="mt-2 text-center text-[0.72em] text-[color:var(--rd-muted)]"
              style={{ fontFamily: READING_SANS }}
            >
              {block.text}
            </figcaption>
          ) : null}
        </figure>
      )
    case 'quote':
      return (
        <blockquote
          {...data}
          className="my-[1.4em] border-s-2 border-[color:var(--rd-rule)] ps-[1em] text-[color:var(--rd-muted)] italic"
        >
          <LinkedText text={block.text} links={block.links} onLink={onLink} />
        </blockquote>
      )
    default:
      return (
        <p {...data} className="my-[1em]">
          <LinkedText text={block.text} links={block.links} onLink={onLink} />
        </p>
      )
  }
}
