import type {
  TaskQuery,
  TaskStatusCategory,
  TrackerAdapterId
} from '../../../../../shared/fleet/trackers/tracker-types'
import { isTrackerAdapterId } from '../../../../../shared/fleet/trackers/tracker-types'
import { jsonRecord } from '../../../../../shared/fleet/trackers/json-record'

export type CategoryFilter = 'open' | 'all' | 'done'

/** Marker for "no assignee" in the assignee filter; null means "anyone". */
export const UNASSIGNED = '__unassigned__'

export type TaskFilters = {
  text: string
  category: CategoryFilter
  statusId: string | null
  assigneeId: string | null
  label: string | null
}

export const DEFAULT_FILTERS: TaskFilters = {
  text: '',
  category: 'open',
  statusId: null,
  assigneeId: null,
  label: null
}

export type SavedFilter = {
  id: string
  name: string
  adapter: TrackerAdapterId
  sourceId: string
  filters: TaskFilters
}

const SAVED_KEY = 'forca.fleetTasks.savedFilters'

function categoriesFor(filter: CategoryFilter): TaskStatusCategory[] | undefined {
  return filter === 'open' ? ['todo', 'doing'] : filter === 'done' ? ['done'] : undefined
}

export function queryFor(
  sourceId: string,
  filters: TaskFilters
): Omit<TaskQuery, 'cursor' | 'limit'> {
  return {
    sourceId,
    text: filters.text.trim() || undefined,
    categories: categoriesFor(filters.category),
    ...(filters.statusId ? { statusIds: [filters.statusId] } : {}),
    ...(filters.assigneeId
      ? { assigneeId: filters.assigneeId === UNASSIGNED ? null : filters.assigneeId }
      : {}),
    ...(filters.label ? { label: filters.label } : {})
  }
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

function readFilters(value: unknown): TaskFilters | null {
  const raw = jsonRecord(value)
  if (!raw) {
    return null
  }
  const category = raw.category === 'all' || raw.category === 'done' ? raw.category : 'open'
  return {
    text: typeof raw.text === 'string' ? raw.text : '',
    category,
    statusId: text(raw.statusId),
    assigneeId: text(raw.assigneeId),
    label: text(raw.label)
  }
}

/** Saved filters live in this window's storage; they name a tracker's source, not a host. */
export function readSavedFilters(): SavedFilter[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) {
    return []
  }
  return parsed.flatMap((entry) => {
    const raw = jsonRecord(entry)
    const filters = readFilters(raw?.filters)
    const id = text(raw?.id)
    const name = text(raw?.name)
    const sourceId = text(raw?.sourceId)
    return raw && filters && id && name && sourceId && isTrackerAdapterId(raw.adapter)
      ? [{ id, name, adapter: raw.adapter, sourceId, filters }]
      : []
  })
}

export function writeSavedFilters(filters: SavedFilter[]): void {
  localStorage.setItem(SAVED_KEY, JSON.stringify(filters))
}
