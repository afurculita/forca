// Forca fork: one row of the reading view's text (fleet/plans/reading-mode.md, steps 2 and 3): a
// block, a how-to step with a check box, a pull quote, or a fold. Parts that arrive after the view
// showed carry data-reading-new and fade in (see reading-shape.css).
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Checkbox } from '@/components/ui/checkbox'
import type { ReadingBlock } from './reading-article'
import type { ReadingRow } from './reading-arrange'
import { READING_SANS } from './reading-theme'
import { ReadingBlockView } from './ReadingBlocks'

type OnLink = (href: string) => void

export const newPart = (late: boolean): { 'data-reading-new'?: '' } =>
  late ? { 'data-reading-new': '' } : {}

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

export function ReadingRowView({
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
  const foldName = (fold: Extract<ReadingRow, { kind: 'fold' }>): string =>
    fold.hint === 'specs'
      ? t('fleet.reading.moreSpecs', 'More specs')
      : fold.hint === 'references'
        ? t('fleet.reading.references', 'References')
        : fold.hint === 'appendix'
          ? t('fleet.reading.appendix', 'Appendix')
          : ''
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
          {row.label ||
            foldName(row) ||
            t('fleet.reading.folded', '{{count}} folded', { count: row.blocks.length })}
        </summary>
        <div className="border-s-2 border-[color:var(--rd-rule)] ps-[1em] text-[0.92em] text-[color:var(--rd-muted)]">
          {row.blocks.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} copyable={copyCode} />
          ))}
        </div>
      </details>
    )
  }
  if (row.pull) {
    return (
      <div data-reading-pull="">
        <ReadingBlockView block={row.block} onLink={onLink} />
      </div>
    )
  }
  return row.check ? (
    <CheckBlock block={row.block} onLink={onLink} />
  ) : (
    <ReadingBlockView block={row.block} onLink={onLink} copyable={copyCode} />
  )
}
