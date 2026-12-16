// Forca fork: the product shape's top parts (fleet/plans/reading-mode.md, step 3): the "At a glance"
// card (prices with their fine print, the name and key specs), pros and cons, and one comparison
// table at full width with a sticky first column. All of it is the page's own blocks, moved up.
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingBlock } from './reading-article'
import type { ReadingProductTop } from './reading-shapes'
import { ReadingBlockView } from './ReadingBlocks'
import type { OnLink } from './ReadingLinkedText'

/** Pros and cons: a heading starts a group; two groups sit side by side when there is room. */
function ProsCons({ blocks, onLink }: { blocks: ReadingBlock[]; onLink: OnLink }) {
  const groups: ReadingBlock[][] = []
  for (const block of blocks) {
    const last = groups.at(-1)
    if (block.kind === 'heading' || !last) {
      groups.push([block])
    } else {
      last.push(block)
    }
  }
  return (
    <section data-reading-pros="">
      {groups.map((group) => (
        <div key={group[0]?.id} data-reading-pros-group="">
          {group.map((block) => (
            <ReadingBlockView key={block.id} block={block} onLink={onLink} />
          ))}
        </div>
      ))}
    </section>
  )
}

/** The table that compares best, across the pane's width, its first column kept in view. */
function CompareTable({ block }: { block: ReadingBlock }): React.JSX.Element {
  const [head, ...body] = block.rows ?? []
  const named = block.header !== false && head !== undefined
  const rows = named ? body : (block.rows ?? [])
  return (
    <section data-reading-block={block.id} data-reading-compare="">
      {block.text ? <div data-reading-compare-caption="">{block.text}</div> : null}
      <div data-reading-compare-scroll="">
        <table>
          {named ? (
            <thead>
              <tr>
                {head.map((cell, index) => (
                  // oxlint-disable-next-line react-doctor/no-array-index-as-key -- cells are positional and never reorder.
                  <th key={index} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          <tbody>
            {rows.map((row, rowIndex) => (
              // oxlint-disable-next-line react-doctor/no-array-index-as-key -- rows are positional and never reorder.
              <tr key={rowIndex}>
                {row.map((cell, index) =>
                  index === 0 ? (
                    // oxlint-disable-next-line react-doctor/no-array-index-as-key -- cells are positional and never reorder.
                    <th key={index} scope="row">
                      {cell}
                    </th>
                  ) : (
                    // oxlint-disable-next-line react-doctor/no-array-index-as-key -- cells are positional and never reorder.
                    <td key={index}>{cell}</td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function ReadingProductParts({
  top,
  onLink
}: {
  top: ReadingProductTop
  onLink: OnLink
}): React.JSX.Element {
  const t = useTranslate()
  const card = top.prices.length > 0 || top.glance.length > 0
  return (
    <>
      {card ? (
        <section data-reading-glance="">
          <div data-reading-part-label="">{t('fleet.reading.atAGlance', 'At a glance')}</div>
          {top.prices.map((price) => (
            <div key={price.block.id} data-reading-price="">
              <div data-reading-price-value="">
                <ReadingBlockView block={price.block} onLink={onLink} />
              </div>
              {price.notes.map((note) => (
                <div key={note.id} data-reading-price-note="">
                  <ReadingBlockView block={note} onLink={onLink} />
                </div>
              ))}
            </div>
          ))}
          {top.glance.length > 0 ? (
            <div data-reading-specs="">
              {top.glance.map((block) => (
                <ReadingBlockView key={block.id} block={block} onLink={onLink} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {top.pros.length > 0 ? <ProsCons blocks={top.pros} onLink={onLink} /> : null}
      {top.table ? <CompareTable block={top.table} /> : null}
    </>
  )
}
