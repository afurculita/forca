// Forca fork: a discussion page in the reading view (fleet/plans/reading-mode.md, "Threads built").
// The post, then the comment tree: each level indented with a thin line (up to 5 levels), and the
// line or "N replies" folds and opens a branch without moving the comment that was clicked. Deep
// replies start folded. The agent's plan adds a summary, the best answer, "Top threads" and folds
// for low-value replies. Branch state lives in <details>, so jumping to a comment can open it.
import { useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingArticle } from './reading-article'
import { keepInPlace } from './reading-anchor'
import { READ_LINE_PX } from './reading-math'
import {
  THREAD_INDENT_CAP,
  opensByDefault,
  type ThreadArrangement,
  type ThreadNode
} from './reading-thread'
import { READING_SANS } from './reading-theme'
import { ReadingCommentView } from './ReadingComment'
import type { OnLink } from './ReadingLinkedText'
import { ReadingOutline, ReadingSummary } from './ReadingPlanParts'
import { ReadingThreadPost } from './ReadingThreadPost'

type OnJump = (blockId: string) => void

type TreeContext = {
  onLink: OnLink
  folded: ReadonlyMap<string, string>
  liftedIds: ReadonlySet<string>
  reveal: ReadonlySet<string>
  late: boolean
}

const newPart = (late: boolean): { 'data-reading-new'?: '' } =>
  late ? { 'data-reading-new': '' } : {}

/** A comment's replies: folded behind "N replies", or open with a line that folds them. */
function Branch({ node, ctx }: { node: ThreadNode; ctx: TreeContext }): React.JSX.Element {
  const t = useTranslate()
  const ref = useRef<HTMLDetailsElement | null>(null)
  const depth = node.block.comment?.depth ?? 0
  const indented = depth < THREAD_INDENT_CAP
  const replies = t('fleet.reading.thread.replies', '{{count}} replies', {
    count: node.replies,
    defaultValue_one: '{{count}} reply'
  })
  const toggle = (event: React.MouseEvent): void => {
    event.preventDefault()
    const details = ref.current
    // The comment itself stays still: its item's first child (the comment, or the fold holding it).
    const item = details?.closest<HTMLElement>('[data-thread-item]')
    const head = item?.firstElementChild
    if (details && head instanceof HTMLElement) {
      keepInPlace(
        head,
        () => {
          details.open = !details.open
        },
        READ_LINE_PX
      )
      // The control that was used hides; focus moves to the one now shown, so keys keep working.
      // A branch that just opened cannot take focus at once: the view holds it until then.
      if (details.open) {
        const line = details.querySelector<HTMLElement>(
          ':scope > [data-thread-children] > [data-thread-line]'
        )
        details.closest<HTMLElement>('[data-reading-scroller]')?.focus({ preventScroll: true })
        setTimeout(() => line?.focus({ preventScroll: true }), 0)
      } else {
        details.querySelector<HTMLElement>(':scope > summary')?.focus({ preventScroll: true })
      }
    }
  }
  return (
    <details ref={ref} data-thread-branch="" open={opensByDefault(node, ctx.reveal)}>
      <summary data-thread-more="" style={{ fontFamily: READING_SANS }} onClick={toggle}>
        <ChevronRight aria-hidden className="size-3.5" />
        {replies}
      </summary>
      <div data-thread-children="" data-thread-capped={indented ? undefined : ''}>
        {indented ? (
          <button
            type="button"
            data-thread-line=""
            aria-label={t('fleet.reading.thread.fold', 'Fold {{replies}}', { replies })}
            title={t('fleet.reading.thread.fold', 'Fold {{replies}}', { replies })}
            onClick={toggle}
          />
        ) : null}
        <ol data-thread-list="">
          {node.children.map((child) => (
            <Item key={child.block.id} node={child} ctx={ctx} />
          ))}
        </ol>
      </div>
    </details>
  )
}

function Item({ node, ctx }: { node: ThreadNode; ctx: TreeContext }): React.JSX.Element {
  const t = useTranslate()
  const { block } = node
  const label = ctx.folded.get(block.id)
  const body = ctx.liftedIds.has(block.id) ? (
    <p data-thread-moved="" style={{ fontFamily: READING_SANS }}>
      {t('fleet.reading.thread.movedUp', '{{author}} · shown at the top', {
        author: block.comment?.author ?? ''
      })}
    </p>
  ) : (
    <ReadingCommentView block={block} onLink={ctx.onLink} />
  )
  const branch = node.children.length > 0 ? <Branch node={node} ctx={ctx} /> : null
  return (
    <li data-thread-item="" data-thread-top={block.comment?.depth === 0 ? '' : undefined}>
      {label === undefined ? (
        <>
          {body}
          {branch}
        </>
      ) : (
        <details data-reading-fold="" data-thread-low="" {...newPart(ctx.late)}>
          <summary style={{ fontFamily: READING_SANS }}>
            <ChevronRight aria-hidden className="size-3.5" />
            {[block.comment?.author, label || t('fleet.reading.thread.lowValue', 'folded')]
              .filter(Boolean)
              .join(' · ')}
          </summary>
          {body}
          {branch}
        </details>
      )}
    </li>
  )
}

/** Everything in a thread's reading view: post, plan parts, the comment tree, the site's next page. */
export function ReadingThreadBody({
  article,
  arrangement,
  reveal,
  onLink,
  onJump,
  late
}: {
  article: ReadingArticle
  arrangement: ThreadArrangement
  /** Comments whose replies open at once: the path to where the page was scrolled. */
  reveal: ReadonlySet<string>
  onLink: OnLink
  onJump: OnJump
  late: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const { summary, outline, lifted, liftedIds, post, tree, folded } = arrangement
  const ctx: TreeContext = { onLink, folded, liftedIds, reveal, late }
  const more = article.thread?.moreUrl ?? ''
  return (
    <>
      <ReadingThreadPost article={article} blocks={post} onLink={onLink} />
      {summary.length > 0 ? <ReadingSummary items={summary} onJump={onJump} late={late} /> : null}
      <ReadingOutline
        items={outline}
        pinned={false}
        onJump={onJump}
        late={late}
        placement="inline"
        label={t('fleet.reading.thread.topThreads', 'Top threads')}
      />
      {lifted.length > 0 ? (
        <section data-reading-lifted="" data-thread-lifted="" {...newPart(late)}>
          <div data-thread-lifted-label="" style={{ fontFamily: READING_SANS }}>
            {t('fleet.reading.thread.bestAnswer', 'Best answer')}
          </div>
          {lifted.map((block) => (
            <ReadingCommentView key={block.id} block={block} onLink={onLink} />
          ))}
        </section>
      ) : null}
      <ol data-thread-tree="">
        {tree.map((node) => (
          <Item key={node.block.id} node={node} ctx={ctx} />
        ))}
      </ol>
      {more ? (
        <a
          href={more}
          data-thread-more-link=""
          style={{ fontFamily: READING_SANS }}
          onClick={(event) => {
            event.preventDefault()
            onLink(more)
          }}
        >
          {t('fleet.reading.thread.moreComments', 'More comments on the site')}
        </a>
      ) : null}
    </>
  )
}
