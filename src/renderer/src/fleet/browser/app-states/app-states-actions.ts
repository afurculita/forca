import { create } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type {
  FleetAppStateResult,
  FleetAppStateSummary
} from '../../../../../shared/fleet/app-states'

// Forca fork (LOCAL-270): the page waiting for a name to save its state under, and the save,
// restore and delete actions with their messages. The state itself never reaches the renderer.

type SavePrompt = { browserPageId: string; pageUrl: string }

export const useSaveStatePrompt = create<{
  prompt: SavePrompt | null
  ask: (prompt: SavePrompt) => void
  close: () => void
}>((set) => ({
  prompt: null,
  ask: (prompt) => set({ prompt }),
  close: () => set({ prompt: null })
}))

/** Bumped after a save or delete, so an open list reads again. */
export const useAppStatesRevision = create<{ revision: number; bump: () => void }>((set) => ({
  revision: 0,
  bump: () => set((state) => ({ revision: state.revision + 1 }))
}))

function failureText(result: Extract<FleetAppStateResult, { ok: false }>): string {
  switch (result.reason) {
    case 'not-local':
      return translate(
        'fleet.appStates.notLocal',
        'Only pages served from this Mac can be saved or restored.'
      )
    case 'no-name':
      return translate('fleet.appStates.noName', 'Give the state a name.')
    case 'storage-read':
      return translate('fleet.appStates.storageRead', 'The page’s storage could not be read.')
    case 'storage-write':
      return translate('fleet.appStates.storageWrite', 'The page’s storage could not be written.')
    case 'too-big':
      return translate('fleet.appStates.tooBig', 'This page stores too much to save.')
    case 'gone':
      return translate('fleet.appStates.gone', 'That saved state is gone.')
    case 'other-origin':
      return translate('fleet.appStates.otherOrigin', 'Open {{origin}} to restore this state.', {
        origin: result.origin ?? ''
      })
    case 'failed':
      return translate('fleet.appStates.failed', 'That did not work. Try again.')
  }
}

export async function listAppStates(pageUrl: string): Promise<FleetAppStateSummary[]> {
  const api = window.api.fleet?.devServer.appStates
  return api ? api.list(pageUrl).catch(() => []) : []
}

export async function saveAppState(browserPageId: string, name: string): Promise<boolean> {
  const api = window.api.fleet?.devServer.appStates
  if (!api) {
    return false
  }
  const result = await api
    .save(browserPageId, name)
    .catch((): FleetAppStateResult => ({ ok: false, reason: 'failed' }))
  if (!result.ok) {
    toast.error(failureText(result))
    return false
  }
  useAppStatesRevision.getState().bump()
  toast.success(translate('fleet.appStates.saved', 'Saved “{{name}}”', { name: result.state.name }))
  return true
}

const NEW_PAGE_RETRY_MS = 500
const NEW_PAGE_TRIES = 20

/**
 * Clears the page's cookies and storage, writes the saved ones, and reloads it. A page opened a
 * moment ago may not have reached the main process yet: `newPage` waits for it a little.
 */
export async function restoreAppState(
  browserPageId: string,
  state: Pick<FleetAppStateSummary, 'id' | 'name'>,
  newPage = false
): Promise<boolean> {
  const api = window.api.fleet?.devServer.appStates
  if (!api) {
    return false
  }
  let result: FleetAppStateResult = { ok: false, reason: 'failed' }
  for (let attempt = 0; attempt < (newPage ? NEW_PAGE_TRIES : 1); attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, NEW_PAGE_RETRY_MS))
    }
    result = await api
      .restore(browserPageId, state.id)
      .catch((): FleetAppStateResult => ({ ok: false, reason: 'failed' }))
    if (result.ok || result.reason !== 'not-local') {
      break
    }
  }
  if (!result.ok) {
    toast.error(failureText(result))
    return false
  }
  toast.success(translate('fleet.appStates.restored', 'Restored “{{name}}”', { name: state.name }))
  return true
}

export async function deleteAppState(id: string): Promise<void> {
  await window.api.fleet?.devServer.appStates.remove(id).catch(() => false)
  useAppStatesRevision.getState().bump()
}
