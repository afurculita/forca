// Forca fork (fleet/plans/command-box.md, step 3): what a key in the Start box's chat input does.
// Pure, so the rule is tested without the input. The input keeps its own keys while its @ or /
// menu is open; otherwise ↑↓ and Enter work the list under it.
//
//   ↑ ↓     move in the list (a multi-line message keeps them for the caret)
//   Enter   do the selected row; ⌥ new room; ⇧ open it in the background
//   ⇧Enter  while writing a message: a new line
//   ⌘Enter  always send the text as a message
//   Esc     clear the text, then close the box; in the wide box (⌘J) put it back in the sidebar
//   Tab     take the grey suggestion, when there is one

export type CommandBoxComposerKey =
  | 'composer'
  | 'move'
  | 'submit'
  | 'background'
  | 'send'
  | 'clear'
  | 'dismiss'
  | 'narrow'
  | 'accept'

type KeyEvent = {
  key: string
  shiftKey: boolean
  altKey: boolean
  metaKey: boolean
  ctrlKey: boolean
}

export function commandBoxComposerKey(
  event: KeyEvent,
  state: {
    pickerOpen: boolean
    message: boolean
    text: string
    mac: boolean
    wide?: boolean
    /** A grey suggestion shows under the text. */
    suggestion?: boolean
  }
): CommandBoxComposerKey {
  if (state.pickerOpen) {
    return 'composer'
  }
  const command = state.mac ? event.metaKey : event.ctrlKey
  const hasText = state.text.trim() !== ''
  switch (event.key) {
    case 'ArrowUp':
    case 'ArrowDown':
      if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) {
        return 'composer'
      }
      return state.message && state.text.includes('\n') ? 'composer' : 'move'
    case 'Enter':
      if (command) {
        return hasText ? 'send' : 'composer'
      }
      if (event.shiftKey) {
        return state.message ? 'composer' : 'background'
      }
      return 'submit'
    case 'Tab':
      return state.suggestion && !(event.shiftKey || event.altKey || event.metaKey || event.ctrlKey)
        ? 'accept'
        : 'composer'
    case 'Escape':
      if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) {
        return 'composer'
      }
      if (state.wide) {
        return 'narrow'
      }
      return hasText ? 'clear' : 'dismiss'
    default:
      return 'composer'
  }
}
