import { getEffectiveProjectGroupManualRank } from '../../../../shared/project/groups/project-groups'
import type { SpaceId } from './spaces-model'

/** The section id of projects that sit in no project group. */
export const NO_GROUP = ''

export type NavRepo = {
  id: string
  displayName: string
  projectGroupId?: string | null
  projectGroupOrder?: number
}

export type NavGroup = {
  id: string
  name: string
  tabOrder: number
  parentGroupId: string | null
}

export type NavProject = { id: SpaceId; name: string }

/** One project group as the tree and the sheet show it; `id` is NO_GROUP for "Not in a group". */
export type NavSection = { id: string; name: string; projects: NavProject[] }

/** Groups depth first, each level by the user's order (tabOrder); a child is named "Parent / Child". */
function orderedGroups(groups: readonly NavGroup[]): { id: string; name: string }[] {
  const known = new Set(groups.map((group) => group.id))
  const byOrder = [...groups].sort(
    (a, b) => a.tabOrder - b.tabOrder || a.name.localeCompare(b.name)
  )
  const out: { id: string; name: string }[] = []
  const seen = new Set<string>()
  const visit = (parent: string | null, prefix: string): void => {
    for (const group of byOrder) {
      const groupParent =
        group.parentGroupId && known.has(group.parentGroupId) ? group.parentGroupId : null
      if (groupParent !== parent || seen.has(group.id)) {
        continue
      }
      seen.add(group.id)
      const name = prefix ? `${prefix} / ${group.name}` : group.name
      out.push({ id: group.id, name })
      visit(group.id, name)
    }
  }
  visit(null, '')
  return out
}

/**
 * Every space by the user's own project groups, in their order: a group's folder space first,
 * then its projects by their place in the group. Projects in no group come last.
 */
export function groupSpaces(input: {
  repos: readonly NavRepo[]
  groups: readonly NavGroup[]
  /** Project groups that are spaces of their own (folder workspaces with no project). */
  folderGroups: readonly string[]
  noGroupName: string
}): NavSection[] {
  const rank = new Map(input.repos.map((repo, index) => [repo.id, index]))
  const groupIds = new Set(input.groups.map((group) => group.id))
  const sections: NavSection[] = orderedGroups(input.groups).map((group) => ({
    id: group.id,
    name: group.name,
    projects: input.folderGroups.includes(group.id) ? [{ id: group.id, name: group.name }] : []
  }))
  const byId = new Map(sections.map((section) => [section.id, section]))
  const loose: NavProject[] = []
  const sorted = [...input.repos].sort(
    (a, b) =>
      getEffectiveProjectGroupManualRank(a, rank) - getEffectiveProjectGroupManualRank(b, rank) ||
      (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0)
  )
  for (const repo of sorted) {
    const section =
      repo.projectGroupId && groupIds.has(repo.projectGroupId)
        ? byId.get(repo.projectGroupId)
        : undefined
    const entry = { id: repo.id, name: repo.displayName }
    if (section) {
      section.projects.push(entry)
    }
  }
  // Ungrouped projects keep the order of the project list.
  for (const repo of input.repos) {
    if (!(repo.projectGroupId && groupIds.has(repo.projectGroupId))) {
      loose.push({ id: repo.id, name: repo.displayName })
    }
  }
  const out = sections.filter((section) => section.projects.length > 0)
  if (loose.length > 0) {
    out.push({ id: NO_GROUP, name: input.noGroupName, projects: loose })
  }
  return out
}

/** Every word of the query appears in the text, in any order, ignoring case. */
export function matchesQuery(text: string, query: string): boolean {
  const haystack = text.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export type NavWorkspace = { id: string; displayName: string }

export type TreeRow =
  | { kind: 'group'; key: string; id: string }
  | { kind: 'project'; key: string; id: SpaceId; open: boolean }
  | { kind: 'workspace'; key: string; id: string; space: SpaceId }

/**
 * The rows the tree shows, top to bottom. Without a query: folded groups hide their projects, and
 * an open project lists its workspaces. With a query: projects whose name matches, and projects
 * with matching workspaces (open, listing only those); every group shows.
 */
export function treeRows(input: {
  sections: readonly NavSection[]
  workspaces: ReadonlyMap<SpaceId, readonly NavWorkspace[]>
  folded: readonly string[]
  isOpen: (space: SpaceId) => boolean
  query: string
}): TreeRow[] {
  const query = input.query.trim()
  const rows: TreeRow[] = []
  for (const section of input.sections) {
    const projectRows: TreeRow[] = []
    for (const project of section.projects) {
      const all = input.workspaces.get(project.id) ?? []
      if (!query) {
        const open = input.isOpen(project.id)
        projectRows.push({ kind: 'project', key: `p:${project.id}`, id: project.id, open })
        if (open) {
          projectRows.push(...all.map((ws) => workspaceRow(ws, project.id)))
        }
        continue
      }
      const hits = all.filter((ws) => matchesQuery(`${project.name} ${ws.displayName}`, query))
      const nameHit = matchesQuery(project.name, query)
      if (!nameHit && hits.length === 0) {
        continue
      }
      // A name match alone stays one line; workspace matches open the project to show them.
      const shown = nameHit ? hits.filter((ws) => matchesQuery(ws.displayName, query)) : hits
      const open = shown.length > 0
      projectRows.push({ kind: 'project', key: `p:${project.id}`, id: project.id, open })
      projectRows.push(...shown.map((ws) => workspaceRow(ws, project.id)))
    }
    if (projectRows.length === 0) {
      continue
    }
    rows.push({ kind: 'group', key: `g:${section.id}`, id: section.id })
    if (query || !input.folded.includes(section.id)) {
      rows.push(...projectRows)
    }
  }
  return rows
}

function workspaceRow(ws: NavWorkspace, space: SpaceId): TreeRow {
  return { kind: 'workspace', key: `w:${ws.id}`, id: ws.id, space }
}

/** The row `delta` steps from `key` (clamped to the ends); the first row when `key` is not shown. */
export function stepRow(
  rows: readonly TreeRow[],
  key: string | null,
  delta: number
): string | null {
  if (rows.length === 0) {
    return null
  }
  const index = key ? rows.findIndex((row) => row.key === key) : -1
  if (index < 0) {
    return (delta < 0 ? rows.at(-1) : rows[0])?.key ?? null
  }
  return rows[Math.max(0, Math.min(rows.length - 1, index + delta))]?.key ?? null
}

/** The group or project a row sits under, for ← on a row that cannot fold. */
export function parentRow(rows: readonly TreeRow[], key: string): string | null {
  const index = rows.findIndex((row) => row.key === key)
  const row = rows[index]
  if (!row || row.kind === 'group') {
    return null
  }
  const want = row.kind === 'workspace' ? 'project' : 'group'
  for (let i = index - 1; i >= 0; i--) {
    if (rows[i]?.kind === want) {
      return rows[i]?.key ?? null
    }
  }
  return null
}

/** What a space is doing, for the dock, the tree and the sheet. */
export type SpaceStatus = { working: boolean; waiting: number; lastActivityAt: number }

/**
 * The dock, left to right: the pinned spaces (the ones put in the dock), then the busy ones (an
 * agent working or a chat waiting for you), in project order. ⌘1–9 and the swipe follow it.
 */
export function dockSpaces(input: {
  spaces: readonly SpaceId[]
  pinned: readonly SpaceId[]
  busy: ReadonlySet<SpaceId>
}): SpaceId[] {
  const known = new Set(input.spaces)
  const order = [...new Set(input.pinned.filter((id) => known.has(id)))]
  for (const id of input.spaces) {
    if (input.busy.has(id) && !order.includes(id)) {
      order.push(id)
    }
  }
  return order
}

export type SheetFilter = 'all' | 'busy' | 'waiting' | 'pinned'

export const SHEET_FILTERS: readonly SheetFilter[] = ['all', 'busy', 'waiting', 'pinned']

export function passesSheetFilter(
  filter: SheetFilter,
  status: SpaceStatus | undefined,
  pinned: boolean
): boolean {
  switch (filter) {
    case 'busy':
      return Boolean(status && (status.working || status.waiting > 0))
    case 'waiting':
      return (status?.waiting ?? 0) > 0
    case 'pinned':
      return pinned
    default:
      return true
  }
}

/** How many spaces each filter chip keeps. */
export function sheetFilterCounts(
  spaces: readonly SpaceId[],
  status: ReadonlyMap<SpaceId, SpaceStatus>,
  pinned: ReadonlySet<SpaceId>
): Record<SheetFilter, number> {
  const counts: Record<SheetFilter, number> = { all: 0, busy: 0, waiting: 0, pinned: 0 }
  for (const id of spaces) {
    for (const filter of SHEET_FILTERS) {
      if (passesSheetFilter(filter, status.get(id), pinned.has(id))) {
        counts[filter]++
      }
    }
  }
  return counts
}

/**
 * "Recent & busy": spaces waiting for you, then working, then the most recently used, up to
 * `limit`. Every busy space is in it, even past the limit, so none is missed.
 */
export function recentAndBusy(
  spaces: readonly SpaceId[],
  status: ReadonlyMap<SpaceId, SpaceStatus>,
  limit: number
): SpaceId[] {
  const score = (id: SpaceId): number => {
    const entry = status.get(id)
    return entry ? (entry.waiting > 0 ? 2 : entry.working ? 1 : 0) : 0
  }
  return [...spaces]
    .filter((id) => (status.get(id)?.lastActivityAt ?? 0) > 0 || score(id) > 0)
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        (status.get(b)?.lastActivityAt ?? 0) - (status.get(a)?.lastActivityAt ?? 0)
    )
    .slice(0, Math.max(limit, spaces.filter((id) => score(id) > 0).length))
}
