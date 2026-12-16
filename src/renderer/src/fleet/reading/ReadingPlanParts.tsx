// Forca fork: the parts the agent's plan adds to the reading view (fleet/plans/reading-mode.md,
// step 2): the AI summary, the outline, folds, lifted blocks and how-to check boxes. Parts that
// arrive after the view showed carry data-reading-new and fade in (see reading-shape.css).
import { useState } from 'react'
import { ChevronRight, Sparkles } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Checkbox } from '@/components/ui/checkbox'
import type {
  ReadingOutlineItem,
  ReadingSummaryItem
} from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingBlock } from './reading-article'
import type { ReadingArrangement, ReadingRow } from './reading-arrange'
import { READING_SANS } from './reading-theme'
import { ReadingBlockView } from './ReadingBlocks'

type OnLink = (href: string) => void
type OnJump = (blockId: string) => void

const newPart = (late: boolean): { 'data-reading-new'?: '' } =>
  late ? { 'data-reading-new': '' } : {}

export function ReadingSummary({
  items,
  onJump,
  late
}: {
  items: ReadingSummaryItem[]
  onJump: OnJump
  late: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const toSource = t('fleet.reading.toSource', 'Go to where this comes from')
  return (
    <section
      data-reading-summary=""
      {...newPart(late)}
      className="mb-9 rounded-lg border border-[color:var(--rd-rule)] px-4 py-3"
    >
      <div
        data-reading-ai=""
        className="mb-1.5 flex items-center gap-1.5 text-[0.68em] tracking-[0.06em] text-[color:var(--rd-muted)] uppercase"
        style={{ fontFamily: READING_SANS }}
      >
        <Sparkles aria-hidden className="size-3" />
        {t('fleet.reading.aiSummary', 'AI summary')}
      </div>
      <ul className="m-0 list-none p-0">
        {items.map((item) => (
          <li key={item.text} className="my-[0.3em]">
            <button
              type="button"
              data-reading-summary-item=""
              data-reading-from={item.from[0]}
              title={toSource}
              onClick={() => onJump(item.from[0] ?? '')}
              className="text-start text-[0.9em] leading-[1.5] decoration-[color:var(--rd-rule)] underline-offset-[3px] hover:underline"
            >
              {item.text}
              <span aria-hidden className="ms-1.5 text-[0.8em] text-[color:var(--rd-muted)]">
                ↗
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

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

function CheckBlock({ block, onLink }: { block: ReadingBlock; onLink: OnLink }): React.JSX.Element {
  const [done, setDone] = useState<Record<number, boolean>>({})
  const toggle = (index: number): void => setDone((now) => ({ ...now, [index]: !now[index] }))
  if (block.kind === 'list') {
    return (
      <ul data-reading-block={block.id} data-reading-check="" className="my-[1em] list-none p-0">
        {(block.items ?? []).map((item, index) => (
          // oxlint-disable-next-line react-doctor/no-array-index-as-key -- items are positional and never reorder.
          <li key={index} className="my-[0.45em] flex items-baseline gap-2.5">
            <Checkbox
              checked={done[index] === true}
              onCheckedChange={() => toggle(index)}
              aria-label={item}
            />
            <span data-reading-done={done[index] ? '' : undefined}>{item}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div data-reading-check="" className="flex items-baseline gap-2.5">
      <Checkbox
        checked={done[0] === true}
        onCheckedChange={() => toggle(0)}
        aria-label={block.text.slice(0, 80)}
      />
      <div className="min-w-0 flex-1" data-reading-done={done[0] ? '' : undefined}>
        <ReadingBlockView block={block} onLink={onLink} />
      </div>
    </div>
  )
}

function Row({
  row,
  copyCode,
  onLink,
  late
}: {
  row: ReadingRow
  copyCode: boolean
  onLink: OnLink
  late: boolean
}): React.JSX.Element {
  const t = useTranslate()
  if (row.kind === 'fold') {
    return (
      <details data-reading-fold="" {...newPart(late)} className="group my-[1em]">
        <summary
          className="flex cursor-default list-none items-center gap-1 text-[0.75em] text-[color:var(--rd-muted)] hover:text-[color:var(--rd-fg)]"
          style={{ fontFamily: READING_SANS }}
        >
          <ChevronRight
            aria-hidden
            className="size-3.5 transition-transform group-open:rotate-90"
          />
          {row.label || t('fleet.reading.folded', '{{count}} folded', { count: row.blocks.length })}
        </summary>
        <div className="border-s-2 border-[color:var(--rd-rule)] ps-[1em] text-[0.92em] text-[color:var(--rd-muted)]">
          {row.blocks.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} copyable={copyCode} />
          ))}
        </div>
      </details>
    )
  }
  return row.check ? (
    <CheckBlock block={row.block} onLink={onLink} />
  ) : (
    <ReadingBlockView block={row.block} onLink={onLink} copyable={copyCode} />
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
  const { summary, outline, outlinePinned, lifted, rows, copyCode, shape } = arrangement
  const liftLabel =
    shape === 'howto'
      ? t('fleet.reading.youNeed', 'You need')
      : t('fleet.reading.answer', 'The answer')
  return (
    <>
      {summary.length > 0 ? <ReadingSummary items={summary} onJump={onJump} late={late} /> : null}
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
        <Row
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
