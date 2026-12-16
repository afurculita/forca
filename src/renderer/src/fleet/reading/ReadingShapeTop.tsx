// Forca fork: the parts the product, paper and news shapes draw above the text
// (fleet/plans/reading-mode.md, step 3). They fade in when the plan comes after the view showed.
import type { ReadingShapeTop as Top } from './reading-shapes'
import type { OnLink } from './ReadingLinkedText'
import { ReadingNewsParts } from './ReadingNews'
import { ReadingPaperParts } from './ReadingPaper'
import { ReadingProductParts } from './ReadingProduct'
import { ReadingWikiParts } from './ReadingWikiParts'
import { newPart } from './ReadingRows'
import './reading-shapes.css'

export function ReadingShapeTop({
  top,
  onLink,
  onJump,
  late
}: {
  top: Top
  onLink: OnLink
  onJump: (blockId: string) => void
  late: boolean
}): React.JSX.Element {
  return (
    <div data-reading-top={top.kind} {...newPart(late)}>
      {top.kind === 'product' ? (
        <ReadingProductParts top={top} onLink={onLink} />
      ) : top.kind === 'paper' ? (
        <ReadingPaperParts top={top} onLink={onLink} onJump={onJump} />
      ) : top.kind === 'news' ? (
        <ReadingNewsParts top={top} onJump={onJump} />
      ) : (
        <ReadingWikiParts top={top} onJump={onJump} />
      )}
    </div>
  )
}
