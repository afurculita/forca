import { useFocus, type FocusPopoverView } from './focus-store'

/** ⌥⇧⌘F: opens the Focus popover, or closes it when open. Always acts. */
export function toggleFocusPopover(): boolean {
  const { popoverOpen, setPopoverOpen } = useFocus.getState()
  setPopoverOpen(!popoverOpen)
  return true
}

/** Opens the Focus popover on one of its pages, like the calm card's Settings button. */
export function openFocusPopover(view: FocusPopoverView): void {
  useFocus.setState({ popoverOpen: true, popoverView: view })
}
