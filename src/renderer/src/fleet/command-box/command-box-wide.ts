// Forca fork (fleet/plans/command-box.md, step 5): ⌘J in the open command box pops it out wide
// over the main pane, and ⌘J again puts it back. Only the box's place on screen changes: the same
// elements stay mounted, so the text, pills, selection and focus stay as they were.
import { setStartBoxWide, useStartBox } from '../start-box/start-box-store'
import { useCommandBoxComposer } from './command-box-composer-store'

/** True when the open command box took ⌘J; false leaves the key to its usual action. */
export function toggleCommandBoxWide(): boolean {
  const { groupId, ownList, wide } = useStartBox.getState()
  if (groupId === null || !ownList || !useCommandBoxComposer.getState().active) {
    return false
  }
  setStartBoxWide(!wide)
  return true
}
