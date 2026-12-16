// Forca fork: the sidebar Start box asks one pane's tab bar to open its "+" menu under the box.
// The tab bar owns everything the menu needs, so the box only names the pane and where to anchor.
import { create } from 'zustand'
import { useAppStore } from '@/store/index'

type StartBoxState = {
  /** The box's element; the menu opens under it. */
  anchor: HTMLElement | null
  /** The pane whose "+" menu is open under the box, or null when it is closed. */
  groupId: string | null
}

export const useStartBox = create<StartBoxState>(() => ({ anchor: null, groupId: null }))

export function setStartBoxAnchor(anchor: HTMLElement | null): void {
  if (useStartBox.getState().anchor !== anchor) {
    useStartBox.setState({ anchor })
  }
}

/** The pane in focus: the active pane of the active workspace. */
export function focusedGroupId(): string | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  return (worktreeId ? state.activeGroupIdByWorktree[worktreeId] : null) ?? null
}

/** Opens the focused pane's "+" menu under the box. False when no pane is in focus. */
export function openStartBox(): boolean {
  const groupId = focusedGroupId()
  if (!groupId || !useStartBox.getState().anchor) {
    return false
  }
  useStartBox.setState({ groupId })
  return true
}

export function closeStartBox(): void {
  if (useStartBox.getState().groupId !== null) {
    useStartBox.setState({ groupId: null })
  }
}

/** Read during the tab bar's render, which re-runs when the menu's open state changes. */
export function isStartBoxOpenFor(groupId: string | undefined): boolean {
  return groupId !== undefined && useStartBox.getState().groupId === groupId
}
