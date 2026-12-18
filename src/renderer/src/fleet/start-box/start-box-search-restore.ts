// Forca fork (fleet/plans/start-box-results.md, step 2): after ⇧Enter the tab bar's search field
// starts fresh; this puts the box's text back in it and the cursor at its end.
import { useStartBox } from './start-box-store'
import { START_BOX_LIST_ATTR, startBoxSearchField, typeIntoStartBox } from './start-box-keys'

/** How many frames to keep trying, and how many frames the text must stay before we stop. */
const MAX_FRAMES = 30
const STABLE_FRAMES = 3

/**
 * The old field can still be on screen for a frame, and the fresh one can mount empty after it, so
 * this keeps checking until the same field has held the text for a few frames.
 */
export function restoreStartBoxSearch(): void {
  const text = useStartBox.getState().query
  let frames = 0
  let stable = 0
  let last: HTMLInputElement | null = null
  const attempt = (): void => {
    if (useStartBox.getState().groupId === null) {
      return
    }
    const field = startBoxSearchField(
      document.querySelector(
        `[${START_BOX_LIST_ATTR}] input[role="combobox"], [role="menu"] input[role="combobox"]`
      )
    )
    if (field) {
      const fresh = field !== last || (text !== '' && field.value === '')
      if (fresh) {
        if (text && field.value === '') {
          typeIntoStartBox(field, text)
        }
        field.focus({ preventScroll: true })
        field.setSelectionRange(field.value.length, field.value.length)
        stable = 0
      } else if (document.activeElement !== field) {
        field.focus({ preventScroll: true })
      }
      last = field
      stable += 1
    }
    if (stable < STABLE_FRAMES && ++frames < MAX_FRAMES) {
      window.requestAnimationFrame(attempt)
    }
  }
  window.requestAnimationFrame(attempt)
}
