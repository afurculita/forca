// Forca fork: the Start box menu's recent agent setups, kept across restarts in local storage.
import { useCallback } from 'react'
import { create } from 'zustand'
import type { AgentPickerDraft } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  addRecentSetup,
  parseRecentSetups,
  recentSetupFromDraft,
  type RecentSetup
} from './recent-setups-model'

export const RECENT_SETUPS_KEY = 'forca.startBox.recentSetups.v1'

function readSaved(): readonly RecentSetup[] {
  try {
    return parseRecentSetups(window.localStorage.getItem(RECENT_SETUPS_KEY))
  } catch {
    return []
  }
}

export const useRecentSetups = create<{ list: readonly RecentSetup[] }>(() => ({
  list: typeof window === 'undefined' ? [] : readSaved()
}))

/** Keeps a launched setup at the top of the list. A launch with no choices is not kept. */
export function noteRecentSetup(draft: AgentPickerDraft | undefined): void {
  const setup = draft ? recentSetupFromDraft(draft) : null
  if (!setup) {
    return
  }
  const list = addRecentSetup(useRecentSetups.getState().list, setup)
  useRecentSetups.setState({ list })
  try {
    window.localStorage.setItem(RECENT_SETUPS_KEY, JSON.stringify(list))
  } catch {
    // Storage full or blocked: the list still holds for this run.
  }
}

/** Wraps a menu's agent launch so a started setup is kept. A launch may answer later. */
export function useRecentSetupNote<Row, Entry, Result extends boolean | Promise<boolean>>(
  runLaunch: (row: Row, draft?: AgentPickerDraft, pickerEntry?: Entry) => Result
): (row: Row, draft?: AgentPickerDraft, pickerEntry?: Entry) => Result {
  return useCallback(
    (row: Row, draft?: AgentPickerDraft, pickerEntry?: Entry) => {
      const started = runLaunch(row, draft, pickerEntry)
      if (started === true) {
        noteRecentSetup(draft)
      } else if (started instanceof Promise) {
        void started.then((ok) => ok && noteRecentSetup(draft))
      }
      return started
    },
    [runLaunch]
  )
}
