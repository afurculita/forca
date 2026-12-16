// Forca fork: a wiki article's AI parts in the reading view (fleet/plans/wikipedia.md, step 2):
// "Top questions", each opening to a short answer that goes to the blocks it comes from, and a
// timeline for people, events and histories. Both are model text, marked AI, drawn as plain text.
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingQuestion } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingWikiShapeTop } from './reading-shapes'
import { ReadingTimeline } from './ReadingNews'
import { ReadingAiLabel } from './ReadingSummary'

type OnJump = (blockId: string) => void

function Questions({ items, onJump }: { items: ReadingQuestion[]; onJump: OnJump }) {
  const t = useTranslate()
  const toSource = t('fleet.reading.toSource', 'Go to where this comes from')
  return (
    <section data-reading-questions="">
      <ReadingAiLabel>{t('fleet.reading.wiki.questions', 'Top questions · AI')}</ReadingAiLabel>
      <ul>
        {items.map((item) => (
          <li key={item.q}>
            <details data-reading-question="">
              <summary>{item.q}</summary>
              <p>
                {item.a}
                <button
                  type="button"
                  data-reading-answer-source={item.from[0]}
                  title={toSource}
                  aria-label={toSource}
                  onClick={() => onJump(item.from[0] ?? '')}
                >
                  ↗
                </button>
              </p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ReadingWikiParts({
  top,
  onJump
}: {
  top: ReadingWikiShapeTop
  onJump: OnJump
}): React.JSX.Element {
  return (
    <>
      {top.questions.length > 0 ? <Questions items={top.questions} onJump={onJump} /> : null}
      {top.timeline.length > 0 ? <ReadingTimeline entries={top.timeline} onJump={onJump} /> : null}
    </>
  )
}
