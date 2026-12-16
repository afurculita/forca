// Forca fork: one comment of a discussion page in the reading view (fleet/plans/reading-mode.md,
// "Threads built"): who wrote it and when, small and quiet above the text, then the text in the
// reading font with its real paragraphs, quotes and code. Drawn from plain data, never page HTML.
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingBlock } from './reading-article'
import type { ReadingPart } from './reading-thread-data'
import { LinkedText, type OnLink } from './ReadingLinkedText'
import { READING_MONO, READING_SANS } from './reading-theme'

function Part({ part, onLink }: { part: ReadingPart; onLink: OnLink }): React.JSX.Element {
  switch (part.kind) {
    case 'code':
      return (
        <pre data-thread-code="" style={{ fontFamily: READING_MONO }}>
          <code>{part.text}</code>
        </pre>
      )
    case 'quote':
      return (
        <blockquote data-thread-quote="">
          <LinkedText text={part.text} links={part.links} onLink={onLink} />
        </blockquote>
      )
    case 'list': {
      const List = part.ordered ? 'ol' : 'ul'
      return (
        <List data-thread-list={part.ordered ? 'ordered' : ''}>
          {(part.items ?? []).map((item, index) => (
            // oxlint-disable-next-line react-doctor/no-array-index-as-key -- items are positional and never reorder.
            <li key={index}>{item}</li>
          ))}
        </List>
      )
    }
    default:
      return (
        <p>
          <LinkedText text={part.text} links={part.links} onLink={onLink} />
        </p>
      )
  }
}

/** Author, OP mark, time and score, small and muted. */
export function ReadingCommentMeta({ block }: { block: ReadingBlock }): React.JSX.Element | null {
  const t = useTranslate()
  const comment = block.comment
  if (!comment) {
    return null
  }
  return (
    <div data-thread-meta="" style={{ fontFamily: READING_SANS }}>
      <span data-thread-author="">
        {comment.dead && !comment.author
          ? t('fleet.reading.thread.deleted', 'deleted')
          : comment.author || t('fleet.reading.thread.someone', 'someone')}
      </span>
      {comment.op ? (
        <span data-thread-op="" title={t('fleet.reading.thread.opTitle', 'Wrote the post')}>
          {t('fleet.reading.thread.op', 'OP')}
        </span>
      ) : null}
      {comment.accepted ? (
        <span data-thread-accepted="">{t('fleet.reading.thread.accepted', 'Accepted')}</span>
      ) : null}
      {comment.age ? <span title={comment.time || undefined}>{comment.age}</span> : null}
      {comment.score !== null ? (
        <span>
          {t('fleet.reading.thread.points', '{{count}} points', {
            count: comment.score,
            defaultValue_one: '{{count}} point'
          })}
        </span>
      ) : null}
    </div>
  )
}

/** A comment's text: its paragraphs, quotes, code and lists. */
export function ReadingCommentText({
  block,
  onLink
}: {
  block: ReadingBlock
  onLink: OnLink
}): React.JSX.Element {
  const t = useTranslate()
  const parts = block.comment?.parts ?? []
  return (
    <div data-thread-text="">
      {parts.length === 0 ? (
        <p data-thread-gone="">{t('fleet.reading.thread.gone', 'This comment is gone.')}</p>
      ) : (
        parts.map((part, index) => (
          // oxlint-disable-next-line react-doctor/no-array-index-as-key -- parts are positional and never reorder.
          <Part key={index} part={part} onLink={onLink} />
        ))
      )}
    </div>
  )
}

/** A whole comment, as one block the plan and the scroll mapping can point at. */
export function ReadingCommentView({
  block,
  onLink
}: {
  block: ReadingBlock
  onLink: OnLink
}): React.JSX.Element {
  return (
    <div
      data-reading-block={block.id}
      data-thread-comment=""
      data-thread-depth={block.comment?.depth ?? 0}
      data-thread-dead={block.comment?.dead ? '' : undefined}
    >
      <ReadingCommentMeta block={block} />
      <ReadingCommentText block={block} onLink={onLink} />
    </div>
  )
}
