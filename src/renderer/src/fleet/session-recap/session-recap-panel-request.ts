// Forca fork: a recap row in the chat opens the full recap panel, which the chat's recap bar owns.
// The row sends a DOM event up to its chat pane; the bar in the same pane listens there, so no id
// has to travel with the row.
import { useEffect, useRef, type RefObject } from 'react'
import type { SessionRecapPanelTab } from './SessionRecapPanel'

const EVENT = 'forca-session-recap-open'
const CHAT_ROOT = '[data-native-chat-root]'

/** Opens the recap panel of the chat pane that holds `from`. */
export function requestSessionRecapPanel(from: Element, tab: SessionRecapPanelTab): void {
  from.dispatchEvent(new CustomEvent<SessionRecapPanelTab>(EVENT, { bubbles: true, detail: tab }))
}

export function useSessionRecapPanelRequests(
  anchor: RefObject<HTMLElement | null>,
  onRequest: (tab: SessionRecapPanelTab) => void
): void {
  const latest = useRef(onRequest)
  latest.current = onRequest
  useEffect(() => {
    const root = anchor.current?.closest(CHAT_ROOT)
    if (!root) {
      return
    }
    const listener = (event: Event): void => {
      if (event instanceof CustomEvent && typeof event.detail === 'string') {
        latest.current(event.detail as SessionRecapPanelTab)
      }
    }
    root.addEventListener(EVENT, listener)
    return () => root.removeEventListener(EVENT, listener)
  }, [anchor])
}
