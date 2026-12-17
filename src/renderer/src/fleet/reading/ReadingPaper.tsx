// Forca fork: the paper shape's top parts (fleet/plans/reading-mode.md, step 3): the abstract in a
// quiet box, the key result (shown again, it stays in place in the text), a strip of figures that
// go to each figure where it is, and the glossary. Glossary definitions are model text: marked AI,
// plain text, each term going to the block where it is first used.
import { ChevronRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingGlossaryItem } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingBlock } from './reading-article'
import { isAbstractLabel, startsWithAbstract, type ReadingPaperTop } from './reading-shapes'
import { ReadingBlockView } from './ReadingBlocks'
import type { OnLink } from './ReadingLinkedText'
import { ReadingAiLabel } from './ReadingSummary'

type OnJump = (blockId: string) => void

function FigureStrip({ figures, onJump }: { figures: ReadingBlock[]; onJump: OnJump }) {
  const t = useTranslate()
  const label = t('fleet.reading.figures', 'Figures')
  return (
    <nav data-reading-figures="" aria-label={label}>
      <div data-reading-part-label="">
        {label} · {figures.length}
      </div>
      <div data-reading-figure-strip="">
        {figures.map((figure, index) => (
          <button
            key={figure.id}
            type="button"
            data-reading-figure-tile={figure.id}
            title={figure.text}
            onClick={() => onJump(figure.id)}
          >
            {figure.src ? (
              <img src={figure.src} alt="" loading="lazy" referrerPolicy="no-referrer" />
            ) : (
              <span data-reading-figure-blank="">{index + 1}</span>
            )}
            <span data-reading-figure-caption="">{figure.text}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

function Glossary({ items, onJump }: { items: ReadingGlossaryItem[]; onJump: OnJump }) {
  const t = useTranslate()
  const toSource = t('fleet.reading.firstUse', 'Go to where this term is first used')
  return (
    <details data-reading-glossary="" className="group">
      <summary>
        <ChevronRight aria-hidden className="size-3.5 transition-transform group-open:rotate-90" />
        <ReadingAiLabel>
          {t('fleet.reading.glossary', 'Glossary · AI · {{count}} terms', {
            count: items.length,
            defaultValue_one: 'Glossary · AI · {{count}} term'
          })}
        </ReadingAiLabel>
      </summary>
      <dl>
        {items.map((item) => (
          <div key={item.term} data-reading-term="">
            <dt>
              <button
                type="button"
                data-reading-from={item.from}
                title={toSource}
                onClick={() => onJump(item.from)}
              >
                {item.term}
                <span aria-hidden> ↗</span>
              </button>
            </dt>
            <dd>{item.text}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

export function ReadingPaperParts({
  top,
  onLink,
  onJump
}: {
  top: ReadingPaperTop
  onLink: OnLink
  onJump: OnJump
}): React.JSX.Element {
  const t = useTranslate()
  const abstract = top.abstract.filter((block) => !isAbstractLabel(block))
  // A block that starts with "Abstract" names itself; a second label would repeat it.
  const named = abstract[0] !== undefined && startsWithAbstract(abstract[0])
  return (
    <>
      {abstract.length > 0 ? (
        <section data-reading-abstract="">
          {named ? null : (
            <div data-reading-part-label="">{t('fleet.reading.abstract', 'Abstract')}</div>
          )}
          {abstract.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} />
          ))}
        </section>
      ) : null}
      {top.keyResult.length > 0 ? (
        <section data-reading-key-result="">
          <div data-reading-part-label="">{t('fleet.reading.keyResult', 'Key result')}</div>
          {top.keyResult.map((block) => (
            <div key={block.id} data-reading-key-result-item="">
              <ReadingBlockView block={block} onLink={onLink} echo />
              <button
                type="button"
                data-reading-in-context={block.id}
                onClick={() => onJump(block.id)}
              >
                {t('fleet.reading.inContext', 'Read in context')}
                <span aria-hidden> ↗</span>
              </button>
            </div>
          ))}
        </section>
      ) : null}
      {top.figures.length > 0 ? <FigureStrip figures={top.figures} onJump={onJump} /> : null}
      {top.glossary.length > 0 ? <Glossary items={top.glossary} onJump={onJump} /> : null}
    </>
  )
}
