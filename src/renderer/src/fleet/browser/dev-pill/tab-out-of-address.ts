import { flushSync } from 'react-dom'

/**
 * Forca fork (fleet/plans/dev-pill.md, step 5): the address bar hides the buttons at its end (the
 * dev pill first) while its suggestions are open. Tab out of the bar closes the suggestions before
 * the browser moves the focus, so the buttons are back and Tab lands on the dev pill.
 */
export function closeSuggestionsOnTabOut(
  event: React.KeyboardEvent,
  open: boolean,
  dismissSuggestions: () => void
): void {
  if (event.key !== 'Tab' || event.shiftKey || event.defaultPrevented || !open) {
    return
  }
  flushSync(dismissSuggestions)
}
