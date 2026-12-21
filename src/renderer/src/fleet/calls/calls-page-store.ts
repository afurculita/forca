// Forca fork: which call the Calls page shows, so forca://call/<id> can open one.
import { create } from 'zustand'
import { appStoreActions } from '@/store/actions'

type CallsPageState = {
  selectedId: string | null
  /** A moment to scroll the transcript to, from a forca://call/<id>#t-<s> link. */
  focusMs: number | null
  /** Bumped on each open, so the same moment can be shown twice. */
  focusSeq: number
}

export const useCallsPage = create<CallsPageState>(() => ({
  selectedId: null,
  focusMs: null,
  focusSeq: 0
}))

export function selectCall(id: string | null): void {
  useCallsPage.setState({ selectedId: id, focusMs: null })
}

export function openCallsPage(callId?: string, atMs: number | null = null): void {
  if (callId) {
    useCallsPage.setState((state) => ({
      selectedId: callId,
      focusMs: atMs,
      focusSeq: state.focusSeq + 1
    }))
  }
  appStoreActions.openCallsPage()
}

export function closeCallsPage(): void {
  appStoreActions.closeCallsPage()
}
