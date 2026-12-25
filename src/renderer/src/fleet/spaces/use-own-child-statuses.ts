// Forca fork: some children's words and finishing buttons, read where they show rather than from the
// sidebar's list: a child often lives in another space, so its parent's list is not on screen
// (fleet/plans/child-workspaces.md, steps 4 and 5).
import { useCallback, useMemo } from 'react'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { useLineage } from './SpaceLineageSection'
import { useSpaceRows } from './space-data'
import { useChildStatuses } from './use-child-statuses'
import type { ChildStatus } from './child-finish'

export function useOwnChildStatuses(ids: readonly string[]): ReadonlyMap<string, ChildStatus> {
  const lineage = useLineage()
  const rows = useSpaceRows()
  const chatsOf = useCallback(
    (id: string): readonly DashboardAgentRow[] =>
      [...rows.values()].flat().filter((row) => row.tab.worktreeId === id),
    [rows]
  )
  // Only workspaces that have a parent are children.
  const children = useMemo(() => ids.filter((id) => lineage.parentById.has(id)), [ids, lineage])
  return useChildStatuses(children, lineage, chatsOf, false)
}
