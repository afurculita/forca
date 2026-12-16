// Forca fork: the news shape's top parts (fleet/plans/reading-mode.md, step 3): "Key facts" and a
// timeline of dated events. Both are model text, marked AI and drawn as plain text; each fact and
// each event goes to the block that tells it.
import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingNewsTop, ReadingTimelineEntry } from './reading-shapes'
import { ReadingAiLabel, ReadingSummary } from './ReadingSummary'

type OnJump = (blockId: string) => void

/** Events shown before "N more". */
const TIMELINE_SHOWN = 6

/** Dated events, each going to the block that tells it. The wiki shape draws it too. */
export function ReadingTimeline({
  entries,
  onJump
}: {
  entries: ReadingTimelineEntry[]
  onJump: OnJump
}): React.JSX.Element {
  const t = useTranslate()
  const [all, setAll] = useState(false)
  const shown = all ? entries : entries.slice(0, TIMELINE_SHOWN)
  const toSource = t('fleet.reading.toSource', 'Go to where this comes from')
  return (
    <section data-reading-timeline="">
      <ReadingAiLabel>{t('fleet.reading.timeline', 'Timeline · AI')}</ReadingAiLabel>
      <ol>
        {shown.map((entry) => (
          <li key={`${entry.date}-${entry.from}`}>
            <button
              type="button"
              data-reading-event={entry.from}
              title={toSource}
              onClick={() => onJump(entry.from)}
            >
              <span data-reading-event-date="">{entry.date}</span>
              <span data-reading-event-text="">{entry.text ?? entry.source}</span>
            </button>
          </li>
        ))}
      </ol>
      {entries.length > shown.length ? (
        <button type="button" data-reading-timeline-more="" onClick={() => setAll(true)}>
          {t('fleet.reading.moreEvents', '{{count}} more', {
            count: entries.length - shown.length
          })}
        </button>
      ) : null}
    </section>
  )
}

export function ReadingNewsParts({
  top,
  onJump
}: {
  top: ReadingNewsTop
  onJump: OnJump
}): React.JSX.Element {
  return (
    <>
      {top.facts.length > 0 ? (
        <ReadingSummary items={top.facts} onJump={onJump} late={false} facts />
      ) : null}
      {top.timeline.length > 0 ? <ReadingTimeline entries={top.timeline} onJump={onJump} /> : null}
    </>
  )
}
