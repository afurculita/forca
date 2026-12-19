import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { layoutLeaves } from './chat-room-model'
import { realSplitPath, splitCards } from './drawn-split-paths'
import { SplitCardCue } from './SplitCardCue'

/**
 * Forca fork (fleet/plans/simple-screens.md, "Outside rooms: a split"): an outside split's parts,
 * each a separate card with a gap between them. Parts inside a room keep their thin line, so the
 * two kinds look different. `renderCard` draws one card's tree at its real place in the layout.
 */
export function OutsideSplitCards({
  node,
  renderCard
}: {
  node: TabGroupLayoutNode
  renderCard: (card: TabGroupLayoutNode, path: string) => React.JSX.Element
}): React.JSX.Element {
  const cards = splitCards(node)
  const column = node.type === 'split' && node.direction === 'vertical'
  return (
    <div
      data-outside-split={column ? 'column' : 'row'}
      className="flex min-h-0 min-w-0 flex-1 gap-2 bg-muted/50 p-1.5"
      style={{ flexDirection: column ? 'column' : 'row' }}
    >
      {cards.map((card) => {
        const leaves = layoutLeaves(card)
        const key = leaves.join('|')
        return (
          <div
            key={key}
            data-outside-split-card={key}
            className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg border border-border bg-background shadow-sm"
          >
            {renderCard(card, realSplitPath(card) ?? '')}
            {/* Step 7: the cue after a click on this part's sidebar row. */}
            <SplitCardCue groupIds={leaves} />
          </div>
        )
      })}
    </div>
  )
}
