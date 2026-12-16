// Forca fork: the parts the agent's plan adds to the reading view (fleet/plans/reading-mode.md,
// steps 2 and 3): the AI summary, the outline, lifted blocks, the shape's top parts, then the rows.
// Parts that arrive after the view showed carry data-reading-new and fade in (see reading-shape.css).
import { ChevronRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingOutlineItem } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArrangement } from './reading-arrange'
import { READING_SANS } from './reading-theme'
import { ReadingBlockView } from './ReadingBlocks'
import { newPart, ReadingRowView } from './ReadingRows'
import { ReadingShapeTop } from './ReadingShapeTop'
import { ReadingSummary } from './ReadingSummary'

export { ReadingSummary }

type OnLink = (href: string) => void
type OnJump = (blockId: string) => void

function OutlineList({
  items,
  onJump
}: {
  items: ReadingOutlineItem[]
  onJump: OnJump
}): React.JSX.Element {
  return (
    <ol className="m-0 list-none p-0">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            data-reading-outline-item={item.id}
            onClick={() => onJump(item.id)}
            className="w-full truncate py-0.5 text-start text-[color:var(--rd-muted)] hover:text-[color:var(--rd-fg)]"
          >
            {item.label}
          </button>
        </li>
      ))}
    </ol>
  )
}

/** Docs: on screen at the side when there is room (or on top when not). Others: "Contents". */
export function ReadingOutline({
  items,
  pinned,
  onJump,
  late,
  placement,
  label
}: {
  items: ReadingOutlineItem[]
  pinned: boolean
  onJump: OnJump
  late: boolean
  placement: 'rail' | 'inline'
  /** The folded outline's name; "Contents" unless given. */
  label?: string
}): React.JSX.Element | null {
  const t = useTranslate()
  if (items.length === 0 || (placement === 'rail' && !pinned)) {
    return null
  }
  const text = { fontFamily: READING_SANS }
  if (pinned) {
    return (
      <nav
        data-reading-outline={placement}
        data-reading-pinned=""
        {...newPart(late)}
        aria-label={t('fleet.reading.onThisPage', 'On this page')}
        className="text-[0.72em]"
        style={text}
      >
        <div className="mb-1 font-semibold">{t('fleet.reading.onThisPage', 'On this page')}</div>
        <OutlineList items={items} onJump={onJump} />
      </nav>
    )
  }
  return (
    <details
      data-reading-outline="contents"
      {...newPart(late)}
      className="group mb-8 text-[0.78em]"
      style={text}
    >
      <summary className="flex cursor-default list-none items-center gap-1 text-[color:var(--rd-muted)] hover:text-[color:var(--rd-fg)]">
        <ChevronRight aria-hidden className="size-3.5 transition-transform group-open:rotate-90" />
        {label ?? t('fleet.reading.contents', 'Contents')}
      </summary>
      <div className="mt-1 ps-5">
        <OutlineList items={items} onJump={onJump} />
      </div>
    </details>
  )
}

/** Everything under the header: summary, outline, lifted blocks, then the page in order. */
export function ReadingBody({
  arrangement,
  onLink,
  onJump,
  late
}: {
  arrangement: ReadingArrangement
  onLink: OnLink
  onJump: OnJump
  late: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const { summary, outline, outlinePinned, lifted, rows, copyCode, shape, top } = arrangement
  const liftLabel =
    shape === 'howto'
      ? t('fleet.reading.youNeed', 'You need')
      : t('fleet.reading.answer', 'The answer')
  return (
    <>
      {summary.length > 0 ? <ReadingSummary items={summary} onJump={onJump} late={late} /> : null}
      {top ? <ReadingShapeTop top={top} onLink={onLink} onJump={onJump} late={late} /> : null}
      <ReadingOutline
        items={outline}
        pinned={outlinePinned}
        onJump={onJump}
        late={late}
        placement="inline"
      />
      {lifted.length > 0 ? (
        <section
          data-reading-lifted=""
          {...newPart(late)}
          className="mb-8 border-b border-[color:var(--rd-rule)] pb-4"
        >
          <div
            className="text-[0.68em] tracking-[0.06em] text-[color:var(--rd-muted)] uppercase"
            style={{ fontFamily: READING_SANS }}
          >
            {liftLabel}
          </div>
          {lifted.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} copyable={copyCode} />
          ))}
        </section>
      ) : null}
      {rows.map((row) => (
        <ReadingRowView
          key={row.kind === 'fold' ? row.key : row.block.id}
          row={row}
          copyCode={copyCode}
          onLink={onLink}
          late={late}
        />
      ))}
    </>
  )
}
