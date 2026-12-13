import type { FleetLinkWorkspace } from '../../../../shared/fleet/link-window-types'

export type WorkspaceTreeRow = {
  workspace: FleetLinkWorkspace
  depth: number
  /** One flag per ancestor level: true where that level's vertical line continues past this row. */
  guides: boolean[]
  isLastChild: boolean
}

function matches(workspace: FleetLinkWorkspace, query: string): boolean {
  return (
    workspace.name.toLowerCase().includes(query) ||
    workspace.projectName.toLowerCase().includes(query)
  )
}

/**
 * The sidebar's parent/child tree, flattened in display order. The input is already sorted
 * (pinned, manual order); children keep that order under their parent. With a query, matches
 * stay together with their ancestors so the path to each match is visible.
 */
export function buildWorkspaceTree(
  workspaces: FleetLinkWorkspace[],
  rawQuery: string
): WorkspaceTreeRow[] {
  const byId = new Map(workspaces.map((workspace) => [workspace.id, workspace]))
  const childrenOf = new Map<string | null, FleetLinkWorkspace[]>()
  for (const workspace of workspaces) {
    const parentKey = workspace.parentId && byId.has(workspace.parentId) ? workspace.parentId : null
    childrenOf.set(parentKey, [...(childrenOf.get(parentKey) ?? []), workspace])
  }

  const query = rawQuery.trim().toLowerCase()
  const visible = new Set<string>()
  if (query) {
    for (const workspace of workspaces) {
      if (!matches(workspace, query)) {
        continue
      }
      let current: FleetLinkWorkspace | undefined = workspace
      while (current && !visible.has(current.id)) {
        visible.add(current.id)
        current = current.parentId ? byId.get(current.parentId) : undefined
      }
    }
  }
  const isShown = (workspace: FleetLinkWorkspace): boolean => !query || visible.has(workspace.id)

  const rows: WorkspaceTreeRow[] = []
  const walk = (parentId: string | null, depth: number, guides: boolean[]): void => {
    const children = (childrenOf.get(parentId) ?? []).filter(isShown)
    children.forEach((workspace, index) => {
      const isLastChild = index === children.length - 1
      rows.push({ workspace, depth, guides, isLastChild })
      walk(workspace.id, depth + 1, [...guides, !isLastChild])
    })
  }
  walk(null, 0, [])
  return rows
}
