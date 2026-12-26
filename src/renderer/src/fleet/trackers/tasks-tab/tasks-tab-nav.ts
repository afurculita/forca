// Forca fork (FOR-543, fleet/plans/tasks-redesign.md): where the Tasks tab of one workspace is, and
// what every view and page inside it may ask of it. Wave 2 replaces the views, not this contract.

export const TASKS_TAB_VIEWS = ['now', 'roadmap', 'tasks', 'decisions', 'activity'] as const
export type TasksTabView = (typeof TASKS_TAB_VIEWS)[number]

export function isTasksTabView(value: unknown): value is TasksTabView {
  return TASKS_TAB_VIEWS.some((view) => view === value)
}

/**
 * A page over the view. `key` is a task key like FOR-12, or a `forca-task:///` link for a task
 * that has no key (Asana, Custom).
 */
export type TasksTabPage = { kind: 'task'; key: string } | { kind: 'plan'; goalId: string }

/** One place in the tab: a view, and the page open over it, if any. */
export type TasksTabPlace = { view: TasksTabView; page: TasksTabPage | null }

export type TasksTabNav = {
  openTask: (key: string) => void
  openPlan: (goalId: string) => void
  setView: (view: TasksTabView) => void
  back: () => void
}

/** Every view and page in the tab takes these. */
export type TasksTabViewProps = {
  /** The workspace's project (its repo id); everything in the tab is scoped to it. */
  projectId: string
  nav: TasksTabNav
}

export const DEFAULT_TASKS_TAB_PLACE: TasksTabPlace = { view: 'now', page: null }

export function sameTasksTabPlace(a: TasksTabPlace, b: TasksTabPlace): boolean {
  if (a.view !== b.view) {
    return false
  }
  if (!a.page || !b.page) {
    return a.page === b.page
  }
  return a.page.kind === 'task'
    ? b.page.kind === 'task' && a.page.key === b.page.key
    : b.page.kind === 'plan' && a.page.goalId === b.page.goalId
}
