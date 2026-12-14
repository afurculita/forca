import { create } from 'zustand'
import type { BrowserAgentActivityEvent } from '../../../../shared/browser/automation/browser-agent-activity-contract'
import { agentActionLabel } from './agent-drive-labels'
import { DONE_SHOW_MS, applyDriveActivity, trimPages, type PageDrive } from './agent-drive-model'

// Forca fork: the pages agents drive, fed by main's activity events (fleet/plans/agent-driven-tabs.md).

type AgentDriveStore = {
  pages: Record<string, PageDrive>
  /** When the store last changed or a "done" label ran out; views read time from here. */
  now: number
  onActivity: (event: BrowserAgentActivityEvent) => void
  setHeld: (pageId: string, held: boolean) => void
  forget: (pageId: string) => void
}

export const useAgentDrive = create<AgentDriveStore>((set, get) => ({
  pages: {},
  now: Date.now(),
  onActivity: (event) => {
    const now = Date.now()
    const page = applyDriveActivity(
      get().pages[event.browserPageId],
      {
        browserPageId: event.browserPageId,
        worktreeId: event.worktreeId,
        active: event.active,
        ...(event.agentSessionId ? { agentSessionId: event.agentSessionId } : {}),
        actionLabel: agentActionLabel(event.action)
      },
      now
    )
    set((state) => ({
      now,
      pages: trimPages({ ...state.pages, [page.pageId]: page })
    }))
    if (!event.active) {
      setTimeout(() => set({ now: Date.now() }), DONE_SHOW_MS + 50)
    }
  },
  setHeld: (pageId, held) => {
    const page = get().pages[pageId]
    if (!page || page.held === held) {
      return
    }
    void window.api.fleet?.agentWheel.set(pageId, held)
    set((state) => ({
      pages: { ...state.pages, [pageId]: { ...page, held } }
    }))
  },
  forget: (pageId) => {
    const page = get().pages[pageId]
    if (!page) {
      return
    }
    if (page.held) {
      void window.api.fleet?.agentWheel.set(pageId, false)
    }
    set((state) => {
      const pages = { ...state.pages }
      delete pages[pageId]
      return { pages }
    })
  }
}))

export function takeAgentWheel(pageId: string): void {
  useAgentDrive.getState().setHeld(pageId, true)
}

export function giveAgentWheelBack(pageId: string): void {
  useAgentDrive.getState().setHeld(pageId, false)
}
