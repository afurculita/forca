// Forca fork (fleet/plans/command-box.md): how the Start box's chat input works the hidden list
// field under it: hands it the text, reads where the caret is, and submits its form.
import { useStartBox } from '../start-box/start-box-store'
import { startBoxSearchField, typeIntoStartBox } from '../start-box/start-box-keys'
import {
  flatComposerText,
  focusCommandBoxComposer,
  useCommandBoxComposer
} from './command-box-composer-store'

/** The tab bar's search field the list reads, hidden under this input. */
export function listField(): HTMLInputElement | null {
  return startBoxSearchField(
    useStartBox.getState().listSlot?.querySelector('input[role="combobox"]') ?? null
  )
}

export function mirrorIntoList(text: string): void {
  const field = listField()
  const flat = flatComposerText(text)
  if (field && field.value !== flat) {
    typeIntoStartBox(field, flat)
  }
}

/** Whether the caret sits at the very end of the input's text, with nothing selected. */
export function caretAtEnd(editor: Element | null): boolean {
  const selection = window.getSelection()
  if (!editor || !selection?.isCollapsed || !selection.focusNode) {
    return false
  }
  if (!editor.contains(selection.focusNode)) {
    return false
  }
  const rest = document.createRange()
  rest.selectNodeContents(editor)
  rest.setStart(selection.focusNode, selection.focusOffset)
  return rest.toString() === ''
}

/**
 * Submits the list's form once it shows rows, and with text typed, once one of them is selected.
 * Right after a paste the list can still be reading the text it was just given, and it selects no
 * row until the file list and the web address check are ready: an Enter then says "Choose an
 * action." Enter waits for it a moment instead.
 */
export function submitWhenListReady(framesLeft = 90): void {
  const slot = useStartBox.getState().listSlot
  const ready = listField()?.value.trim()
    ? slot?.querySelector('[role="option"][aria-selected="true"]')
    : slot?.querySelector('[role="option"]')
  if (ready || framesLeft <= 0) {
    listField()?.form?.requestSubmit()
    return
  }
  requestAnimationFrame(() => submitWhenListReady(framesLeft - 1))
}

/** Whether no element holds the focus: what is left when the focused one leaves the page. */
function focusOnNothing(): boolean {
  return document.activeElement === null || document.activeElement === document.body
}

/**
 * When a part of the list that held the cursor goes away (an agent's options closing on Esc or ←),
 * the cursor falls to the page body; it goes back to the chat input.
 */
export function reclaimLostFocus(): void {
  if (useCommandBoxComposer.getState().active && focusOnNothing()) {
    focusCommandBoxComposer()
    holdFocusInCommandBox()
  }
}

/**
 * Moves the cursor from a hidden list field to the chat input, and checks again for a few frames:
 * the editor takes the focus a frame late, and the list can hand it back to its field meanwhile.
 */
export function holdFocusInCommandBox(frames = 6): void {
  const active = startBoxSearchField(document.activeElement)
  if ((active && useStartBox.getState().listSlot?.contains(active)) || focusOnNothing()) {
    focusCommandBoxComposer()
  }
  if (frames > 0) {
    requestAnimationFrame(() => holdFocusInCommandBox(frames - 1))
  }
}

const passedOn = new WeakSet<HTMLInputElement>()

/**
 * While the chat input stands in for the list's hidden search field, a call to focus that field
 * (the tab bar giving the cursor back after an agent's options close, or after ⇧Enter) focuses the
 * chat input instead. A focus event can't do this: none fires while a page that just opened holds
 * the window's focus.
 */
export function passListFieldFocus(): void {
  const slot = useStartBox.getState().listSlot
  for (const input of slot?.querySelectorAll<HTMLInputElement>('input[role="combobox"]') ?? []) {
    // An agent's options panel keeps its own model search: the cursor goes there when it opens.
    const field = startBoxSearchField(input)
    if (!field || passedOn.has(field)) {
      continue
    }
    passedOn.add(field)
    const own = HTMLInputElement.prototype.focus
    field.focus = function focus(options?: FocusOptions): void {
      if (useCommandBoxComposer.getState().active && focusCommandBoxComposer()) {
        holdFocusInCommandBox()
      } else {
        own.call(this, options)
      }
    }
  }
}
