// Forca fork (FOR-543): each workspace's Tasks tab place, with back and forward, and its search.
// Kept in localStorage, one entry per workspace, so the tab reopens where it was left and two
// windows moving in different workspaces keep each other's places.
import { create } from 'zustand'
import { createSharedLocalJson } from '../../shared-local-json/shared-local-json'
import {
  DEFAULT_TASKS_TAB_PLACE,
  isTasksTabView,
  sameTasksTabPlace,
  type TasksTabPage,
  type TasksTabPlace
} from './tasks-tab-nav'

export type TasksTabState = {
  place: TasksTabPlace
  back: TasksTabPlace[]
  forward: TasksTabPlace[]
  query: string
}

type Stored = { byWorkspace: Record<string, TasksTabState> }

const HISTORY_LIMIT = 30

export const EMPTY_TASKS_TAB: TasksTabState = {
  place: DEFAULT_TASKS_TAB_PLACE,
  back: [],
  forward: [],
  query: ''
}

function parsePage(raw: unknown): TasksTabPage | null {
  if (typeof raw !== 'object' || raw === null || !('kind' in raw)) {
    return null
  }
  if (raw.kind === 'task' && 'key' in raw && typeof raw.key === 'string' && raw.key) {
    return { kind: 'task', key: raw.key }
  }
  if (raw.kind === 'plan' && 'goalId' in raw && typeof raw.goalId === 'string' && raw.goalId) {
    return { kind: 'plan', goalId: raw.goalId }
  }
  return null
}

function parsePlace(raw: unknown): TasksTabPlace | null {
  if (typeof raw !== 'object' || raw === null || !('view' in raw) || !isTasksTabView(raw.view)) {
    return null
  }
  return { view: raw.view, page: 'page' in raw ? parsePage(raw.page) : null }
}

function parsePlaces(raw: unknown): TasksTabPlace[] {
  return Array.isArray(raw)
    ? raw.flatMap((entry) => parsePlace(entry) ?? []).slice(-HISTORY_LIMIT)
    : []
}

function parseState(raw: unknown): TasksTabState | null {
  if (typeof raw !== 'object' || raw === null || !('place' in raw)) {
    return null
  }
  const place = parsePlace(raw.place)
  if (!place) {
    return null
  }
  return {
    place,
    back: 'back' in raw ? parsePlaces(raw.back) : [],
    forward: 'forward' in raw ? parsePlaces(raw.forward) : [],
    query: 'query' in raw && typeof raw.query === 'string' ? raw.query : ''
  }
}

export function parseTasksTabStored(raw: unknown): Stored {
  const byWorkspace: Record<string, TasksTabState> = {}
  if (typeof raw === 'object' && raw !== null && 'byWorkspace' in raw) {
    const stored: unknown = raw.byWorkspace
    if (typeof stored === 'object' && stored !== null) {
      for (const [worktreeId, entry] of Object.entries(stored)) {
        const state = parseState(entry)
        if (state) {
          byWorkspace[worktreeId] = state
        }
      }
    }
  }
  return { byWorkspace }
}

const shared = createSharedLocalJson({
  key: 'forca.tasksTab.v1',
  parse: parseTasksTabStored,
  delayMs: 300,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'byWorkspace')
})

type Actions = {
  /** Goes to a place; the one left goes on the back list. The same place again does nothing. */
  go: (worktreeId: string, place: TasksTabPlace) => void
  back: (worktreeId: string) => void
  forward: (worktreeId: string) => void
  setQuery: (worktreeId: string, query: string) => void
}

export const useTasksTabs = create<Stored & Actions>((set, get) => {
  const change = (worktreeId: string, next: (current: TasksTabState) => TasksTabState): void => {
    const current = get().byWorkspace[worktreeId] ?? EMPTY_TASKS_TAB
    const updated = next(current)
    if (updated === current) {
      return
    }
    set({ byWorkspace: { ...get().byWorkspace, [worktreeId]: updated } })
    shared.save()
  }
  return {
    ...shared.load(),
    go: (worktreeId, place) =>
      change(worktreeId, (current) =>
        sameTasksTabPlace(current.place, place)
          ? current
          : {
              ...current,
              place,
              back: [...current.back, current.place].slice(-HISTORY_LIMIT),
              forward: []
            }
      ),
    back: (worktreeId) =>
      change(worktreeId, (current) => {
        const previous = current.back.at(-1)
        return previous
          ? {
              ...current,
              place: previous,
              back: current.back.slice(0, -1),
              forward: [current.place, ...current.forward].slice(0, HISTORY_LIMIT)
            }
          : current
      }),
    forward: (worktreeId) =>
      change(worktreeId, (current) => {
        const next = current.forward[0]
        return next
          ? {
              ...current,
              place: next,
              back: [...current.back, current.place].slice(-HISTORY_LIMIT),
              forward: current.forward.slice(1)
            }
          : current
      }),
    setQuery: (worktreeId, query) =>
      change(worktreeId, (current) => (current.query === query ? current : { ...current, query }))
  }
})

shared.connect(
  () => ({ byWorkspace: useTasksTabs.getState().byWorkspace }),
  (value) => useTasksTabs.setState(value)
)

export function useTasksTabState(worktreeId: string): TasksTabState {
  return useTasksTabs((state) => state.byWorkspace[worktreeId] ?? EMPTY_TASKS_TAB)
}
