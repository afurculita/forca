import type { RepoIcon } from '../../../../shared/repository/appearance/repo-icon'
import type { SpaceId } from './spaces-model'

/**
 * A space that holds more than one project, or has its own folder. Every other project is a
 * space by itself, with the project's id, name, colour and icon (as before space records).
 */
export type SpaceRecord = {
  id: SpaceId
  name: string
  color: string
  icon: RepoIcon | null
  /** The space folder (`~/Forca/Spaces/<name>`): an upstream folder project. Null until made. */
  homeRepoId: string | null
  /** The other projects, in sidebar order. A project is in one space at a time. */
  members: string[]
}

export type SpaceRecordsSaved = {
  records: Record<SpaceId, SpaceRecord>
  /** The Personal space, once made. */
  personalId: SpaceId | null
  /** The side pane's width per space, in pixels. */
  paneWidth: Record<SpaceId, number>
}

export const EMPTY_SPACE_RECORDS: SpaceRecordsSaved = {
  records: {},
  personalId: null,
  paneWidth: {}
}

type RepoLike = {
  id: string
  displayName: string
  badgeColor: string
  repoIcon?: RepoIcon | null
  projectGroupId?: string | null
  projectGroupOrder?: number
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseRecord(id: string, value: unknown): SpaceRecord | null {
  if (!isObject(value) || typeof value.name !== 'string' || typeof value.color !== 'string') {
    return null
  }
  const members = Array.isArray(value.members)
    ? value.members.filter((entry): entry is string => typeof entry === 'string')
    : []
  return {
    id,
    name: value.name,
    color: value.color,
    icon: isObject(value.icon) ? (value.icon as RepoIcon) : null,
    homeRepoId: typeof value.homeRepoId === 'string' ? value.homeRepoId : null,
    members
  }
}

export function parseSpaceRecords(value: unknown): SpaceRecordsSaved {
  if (!isObject(value)) {
    return EMPTY_SPACE_RECORDS
  }
  const records: Record<SpaceId, SpaceRecord> = {}
  if (isObject(value.records)) {
    for (const [id, raw] of Object.entries(value.records)) {
      const record = parseRecord(id, raw)
      if (record) {
        records[id] = record
      }
    }
  }
  const paneWidth: Record<SpaceId, number> = {}
  if (isObject(value.paneWidth)) {
    for (const [id, width] of Object.entries(value.paneWidth)) {
      if (typeof width === 'number' && Number.isFinite(width)) {
        paneWidth[id] = width
      }
    }
  }
  const personalId = typeof value.personalId === 'string' ? value.personalId : null
  return { records, personalId, paneWidth }
}

/** The record a project belongs to, as its space folder or as a member. */
export function recordOfRepo(
  records: SpaceRecordsSaved['records'],
  repoId: string
): SpaceRecord | null {
  for (const record of Object.values(records)) {
    if (record.homeRepoId === repoId || record.members.includes(repoId)) {
      return record
    }
  }
  return null
}

/** Each project's space: its record, else the project itself. */
export function spaceOfRepoMap(
  repos: readonly { id: string }[],
  records: SpaceRecordsSaved['records']
): Map<string, SpaceId> {
  const map = new Map<string, SpaceId>()
  for (const repo of repos) {
    map.set(repo.id, repo.id)
  }
  for (const record of Object.values(records)) {
    for (const repoId of [record.homeRepoId, ...record.members]) {
      if (repoId) {
        map.set(repoId, record.id)
      }
    }
  }
  return map
}

/**
 * A record's name, colour and icon. A record made from a project shows that project's, so the
 * project's colour picker and icon still change it; a new space's colour and icon live on its
 * space folder's project, where the same picker sets them.
 */
export function recordLooks(
  record: SpaceRecord,
  own: RepoLike | undefined,
  home: RepoLike | undefined
): { name: string; color: string; icon: RepoIcon | null } {
  if (own) {
    return { name: own.displayName, color: own.badgeColor, icon: own.repoIcon ?? null }
  }
  return {
    name: record.name,
    color: home?.badgeColor ?? record.color,
    icon: home?.repoIcon ?? record.icon
  }
}

/** A space as lists show it: name, colour, icon, and its project group for the All sheet. */
export type SpaceListEntry = {
  id: SpaceId
  displayName: string
  color: string
  icon: RepoIcon | null
  projectGroupId: string | null
  projectGroupOrder?: number
}

/**
 * Every space in project-list order: a project that is in no record is a space by itself; a record
 * takes the place of its first project. Records whose projects are not loaded come last.
 */
export function spaceListEntries(
  repos: readonly RepoLike[],
  records: SpaceRecordsSaved['records']
): SpaceListEntry[] {
  const spaceOf = spaceOfRepoMap(repos, records)
  const byId = new Map(repos.map((repo) => [repo.id, repo]))
  const seen = new Set<SpaceId>()
  const out: SpaceListEntry[] = []
  const pushRecord = (record: SpaceRecord): void => {
    // A record made from a project keeps that project's place in its project group.
    const own = byId.get(record.id)
    const looks = recordLooks(
      record,
      own,
      record.homeRepoId ? byId.get(record.homeRepoId) : undefined
    )
    out.push({
      id: record.id,
      displayName: looks.name,
      color: looks.color,
      icon: looks.icon,
      projectGroupId: own?.projectGroupId ?? null,
      projectGroupOrder: own?.projectGroupOrder
    })
  }
  for (const repo of repos) {
    const space = spaceOf.get(repo.id) ?? repo.id
    if (seen.has(space)) {
      continue
    }
    seen.add(space)
    const record = records[space]
    if (record) {
      pushRecord(record)
    } else {
      out.push({
        id: repo.id,
        displayName: repo.displayName,
        color: repo.badgeColor,
        icon: repo.repoIcon ?? null,
        projectGroupId: repo.projectGroupId ?? null,
        projectGroupOrder: repo.projectGroupOrder
      })
    }
  }
  for (const record of Object.values(records)) {
    if (!seen.has(record.id)) {
      seen.add(record.id)
      pushRecord(record)
    }
  }
  return out
}

/** The projects of a space, space folder first: a record's, else the project itself. */
export function spaceRepoIds(records: SpaceRecordsSaved['records'], space: SpaceId): string[] {
  const record = records[space]
  if (!record) {
    return [space]
  }
  return [...(record.homeRepoId ? [record.homeRepoId] : []), ...record.members]
}

function withoutRepo(
  records: SpaceRecordsSaved['records'],
  repoId: string
): SpaceRecordsSaved['records'] {
  const next: SpaceRecordsSaved['records'] = {}
  for (const [id, record] of Object.entries(records)) {
    next[id] = record.members.includes(repoId)
      ? { ...record, members: record.members.filter((member) => member !== repoId) }
      : record
  }
  return next
}

/**
 * A project joins a space (and leaves any other). A space that is a single project becomes a
 * record first, keeping the project's id, name, colour and icon, so its dock pin and last
 * workspace stay.
 */
export function addMember(
  records: SpaceRecordsSaved['records'],
  space: SpaceId,
  repoId: string,
  spaceRepo: RepoLike | undefined
): SpaceRecordsSaved['records'] {
  const next = withoutRepo(records, repoId)
  const record: SpaceRecord = next[space] ?? {
    id: space,
    name: spaceRepo?.displayName ?? space,
    color: spaceRepo?.badgeColor ?? '#737373',
    icon: spaceRepo?.repoIcon ?? null,
    homeRepoId: null,
    members: spaceRepo ? [spaceRepo.id] : []
  }
  if (record.homeRepoId === repoId || record.members.includes(repoId)) {
    return { ...next, [space]: record }
  }
  return { ...next, [space]: { ...record, members: [...record.members, repoId] } }
}

/** A project leaves its space and becomes a space by itself again. */
export function removeMember(
  records: SpaceRecordsSaved['records'],
  repoId: string
): SpaceRecordsSaved['records'] {
  return withoutRepo(records, repoId)
}

/** The space folder's name: the space's name, with " 2", " 3" when that name is taken. */
export function spaceFolderName(name: string, taken: readonly string[]): string {
  const clean =
    name
      .replace(/[\\/:]/g, '-')
      .trim()
      .replace(/^\.+/, '') || 'Space'
  const lower = new Set(taken.map((entry) => entry.toLowerCase()))
  if (!lower.has(clean.toLowerCase())) {
    return clean
  }
  for (let n = 2; ; n++) {
    const candidate = `${clean} ${n}`
    if (!lower.has(candidate.toLowerCase())) {
      return candidate
    }
  }
}

/** The side pane's width, kept between 260 px and the window less 220 px for the workspace. */
export function clampPaneWidth(width: number, available: number): number {
  const max = Math.max(260, available - 220)
  return Math.round(Math.min(Math.max(width, 260), max))
}

export const DEFAULT_PANE_WIDTH = 420
