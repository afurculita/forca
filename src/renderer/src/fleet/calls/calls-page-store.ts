// Forca fork: which call the Calls page shows, so forca://call/<id> can open one.
import { create } from 'zustand'
import { appStoreActions } from '@/store/actions'

type CallsPageState = { selectedId: string | null }

export const useCallsPage = create<CallsPageState>(() => ({ selectedId: null }))

export function selectCall(id: string | null): void {
  useCallsPage.setState({ selectedId: id })
}

export function openCallsPage(callId?: string): void {
  if (callId) {
    selectCall(callId)
  }
  appStoreActions.openCallsPage()
}

export function closeCallsPage(): void {
  appStoreActions.closeCallsPage()
}
