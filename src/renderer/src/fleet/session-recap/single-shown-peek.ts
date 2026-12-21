// Forca fork: only one chat hover card shows at a time. Each card closes on its own row's pointer
// leave, and when that leave is missed (the row moves or redraws under the pointer) the old card
// stayed up under the next one. Opening a card now closes the one before it.

type ClosePeek = () => void

let shown: ClosePeek | null = null

/** Call when a card opens: closes the card shown before, and marks this one as shown. */
export function claimShownPeek(close: ClosePeek): void {
  if (shown && shown !== close) {
    shown()
  }
  shown = close
}

/** Call when a card closes or its row goes away. */
export function releaseShownPeek(close: ClosePeek): void {
  if (shown === close) {
    shown = null
  }
}
