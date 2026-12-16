// Forca fork: model text in the reading view (fleet/plans/reading-mode.md, steps 2 and 3): the AI
// summary and a news story's key facts. Both are marked AI, drawn as plain text, and each bullet
// goes to the block it comes from.
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingSummaryItem } from '../../../../shared/fleet/reading/reading-plan'
import { newPart } from './ReadingRows'
import { ReadingAiLabel } from './ReadingAiLabel'

export { ReadingAiLabel }

type OnJump = (blockId: string) => void

export function ReadingSummary({
  items,
  onJump,
  late,
  facts = false
}: {
  items: ReadingSummaryItem[]
  onJump: OnJump
  late: boolean
  /** A news story's "Key facts" instead of the AI summary. */
  facts?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const toSource = t('fleet.reading.toSource', 'Go to where this comes from')
  const part = facts ? { 'data-reading-facts': '' } : { 'data-reading-summary': '' }
  const item = facts ? 'data-reading-fact' : 'data-reading-summary-item'
  return (
    <section
      {...part}
      {...newPart(late)}
      className="mb-9 rounded-lg border border-[color:var(--rd-rule)] px-4 py-3"
    >
      <ReadingAiLabel>
        {facts
          ? t('fleet.reading.keyFacts', 'Key facts · AI')
          : t('fleet.reading.aiSummary', 'AI summary')}
      </ReadingAiLabel>
      <ul className="m-0 list-none p-0">
        {items.map((entry) => (
          <li key={entry.text} className="my-[0.3em]">
            <button
              type="button"
              {...{ [item]: '' }}
              data-reading-from={entry.from[0]}
              title={toSource}
              onClick={() => onJump(entry.from[0] ?? '')}
              className="text-start text-[0.9em] leading-[1.5] decoration-[color:var(--rd-rule)] underline-offset-[3px] hover:underline"
            >
              {entry.text}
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
