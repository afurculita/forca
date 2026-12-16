import { useFocus } from './focus-store'

/** ⌥⇧⌘F: opens the Focus popover, or closes it when open. Always acts. */
export function toggleFocusPopover(): boolean {
  const { popoverOpen, setPopoverOpen } = useFocus.getState()
  setPopoverOpen(!popoverOpen)
  return true
}
