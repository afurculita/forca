// Forca fork: the chat's workers show as full-width rows at the bottom of the chat, right above
// the recap strip, instead of a "3 running" chip with a floating panel. worker-strip.css lays the
// panel out in place; this keeps it open.
import './worker-strip.css'

/** The worker panel is always open: the chip's own open or closed choice no longer applies. */
export function forcaWorkerStripExpanded(_chipExpanded: boolean): boolean {
  return true
}
