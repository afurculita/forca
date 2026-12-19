import { useSplitCue } from './split-part-cue'
import './split-part-cue.css'

/**
 * Forca fork (fleet/plans/simple-screens.md, build step 7): the cue on a card of the split on
 * screen, after a click on its part's sidebar row. A ring that flashes once over the card; the
 * card's head lights up meanwhile (split-part-cue.css). `groupIds`: the panes the card draws.
 */
export function SplitCardCue({
  groupIds
}: {
  groupIds: readonly string[]
}): React.JSX.Element | null {
  const at = useSplitCue((state) =>
    state.groupIds.some((id) => groupIds.includes(id)) ? state.at : 0
  )
  // A new key each click, so the flash plays again.
  return at ? <span key={at} aria-hidden data-split-cue="" className="forca-split-cue" /> : null
}
