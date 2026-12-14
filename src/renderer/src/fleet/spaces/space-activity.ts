import { isWaitingForYou, type ChatState, type SpaceId } from './spaces-model'

/** What a project's icon badges count: agents working, chats waiting for you, tasks in progress. */
export type SpaceActivity = { working: number; waiting: number; tasks: number }

export const NO_ACTIVITY: SpaceActivity = { working: 0, waiting: 0, tasks: 0 }

/** A task as the counts need it. `keys` are the links that point at it (its URL, its task URI). */
export type ActivityTask = {
  keys: readonly string[]
  adapter: string
  sourceId: string
  /** Its status is in progress (the "doing" category). */
  doing: boolean
}

/**
 * A project's tasks in progress: its own Local tasks (a Local task's source is the project), and
 * any tracker's task linked to one of its workspaces. Each task counts once.
 */
export function projectTasks<T extends ActivityTask>(
  tasks: readonly T[],
  project: SpaceId,
  linked: ReadonlySet<string>
): T[] {
  return tasks.filter(
    (task) =>
      task.doing &&
      ((task.adapter === 'local' && task.sourceId === project) ||
        task.keys.some((key) => linked.has(key)))
  )
}

/** Every project's counts from its chats (top-level agents) and its tasks in progress. */
export function spaceActivity(
  chats: ReadonlyMap<SpaceId, readonly { state: ChatState }[]>,
  tasks: ReadonlyMap<SpaceId, readonly unknown[]>
): Map<SpaceId, SpaceActivity> {
  const out = new Map<SpaceId, SpaceActivity>()
  for (const id of new Set([...chats.keys(), ...tasks.keys()])) {
    const list = chats.get(id) ?? []
    out.set(id, {
      working: list.filter((chat) => chat.state === 'working').length,
      waiting: list.filter((chat) => isWaitingForYou(chat.state)).length,
      tasks: tasks.get(id)?.length ?? 0
    })
  }
  return out
}

/** Agents working and chats waiting in the projects the dock does not show. */
export function outsideDock(
  activity: ReadonlyMap<SpaceId, SpaceActivity>,
  shownInDock: readonly SpaceId[]
): { working: number; waiting: number } {
  const shown = new Set(shownInDock)
  let working = 0
  let waiting = 0
  for (const [id, entry] of activity) {
    if (!shown.has(id)) {
      working += entry.working
      waiting += entry.waiting
    }
  }
  return { working, waiting }
}

/** A badge's text: nothing for 0, "9+" above 9. */
export function badgeText(count: number): string | null {
  return count <= 0 ? null : count > 9 ? '9+' : String(count)
}
