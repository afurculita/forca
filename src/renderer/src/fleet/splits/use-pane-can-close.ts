import { useAppStoreKey } from '@/store/use-app-store-keys'

/**
 * Whether the pane's ⋯ menu offers "Close split pane": upstream offers it only in a split, but a
 * room's drawn layout can be one pane, which left an empty pane with an empty menu.
 */
export function usePaneCanClose(worktreeId: string, groupId: string, isSplit: boolean): boolean {
  const isEmpty = useAppStoreKey(
    'unifiedTabsByWorktree',
    (all) => !(all[worktreeId] ?? []).some((tab) => tab.groupId === groupId)
  )
  return isSplit || isEmpty
}
