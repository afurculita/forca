// Forca fork: the Memory page is a top-level view, opened from the rail, the sidebar, a workspace's
// right-click menu, the command palette and Settings → Memory. It opens on a workspace's project:
// the one named, else the one in use.
import { useSyncExternalStore } from 'react'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'

export type MemoryPageTab = 'memory' | 'knowledge'
export type MemoryPageTarget = { workspaceId: string | null; tab: MemoryPageTab; seq: number }

let target: MemoryPageTarget = { workspaceId: null, tab: 'memory', seq: 0 }
const listeners = new Set<() => void>()

export function openMemoryPage(
  options: { workspaceId?: string | null; tab?: MemoryPageTab } = {}
): void {
  target = {
    workspaceId: options.workspaceId ?? useAppStore.getState().activeWorktreeId ?? null,
    tab: options.tab ?? 'memory',
    seq: target.seq + 1
  }
  for (const listener of listeners) {
    listener()
  }
  appStoreActions.openMemoryPage()
}

export function closeMemoryPage(): void {
  appStoreActions.closeMemoryPage()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Which project and tab the page was last opened for. */
export function useMemoryPageTarget(): MemoryPageTarget {
  return useSyncExternalStore(subscribe, () => target)
}
