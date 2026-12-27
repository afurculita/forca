import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'

/**
 * Panes with no tabs that the person did not open with Split (upstream marks those as split
 * landings). They stay in the layout but are not drawn; `keep` names panes a room still needs.
 */
export function useStrayEmptyPanes(
  worktreeId: string,
  keep: readonly (string | undefined)[]
): ReadonlySet<string> {
  const landing = useAppStoreKey('splitLandingGroupIds')
  // Joined, so the answer compares by value and callers re-render only when it changes.
  const key = useAppStoreKey('groupsByWorktree', (all) =>
    (all[worktreeId] ?? [])
      .filter((group) => group.tabOrder.length === 0)
      .map((group) => group.id)
      .join('\0')
  )
  const keepKey = keep.filter(Boolean).join('\0')
  return useMemo(() => {
    const kept = new Set(keepKey.split('\0'))
    return new Set(
      (key ? key.split('\0') : []).filter((id) => !kept.has(id) && landing[id] !== worktreeId)
    )
  }, [key, keepKey, landing, worktreeId])
}
