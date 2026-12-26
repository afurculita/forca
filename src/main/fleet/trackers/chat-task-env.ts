// Forca fork: `ORCA_TASK` for a chat linked to a task, set each time its agent starts, so
// `orca fleet-tasks` inside it finds the task (fleet/plans/tasks-redesign.md, In a chat).
import { chatLinkedTask } from '../../../shared/fleet/trackers/chat-goal-tasks'
import { chatTaskRepos } from './chat-task-repos'

const ORCA_TASK = 'ORCA_TASK'
// A start never waits long on task files.
const LOOKUP_MS = 1500

async function linkedKey(sessionId: string): Promise<string | null> {
  const listRepos = chatTaskRepos()
  if (!listRepos) {
    return null
  }
  // Loaded on first use: the trackers stay out of the app's startup.
  const { localProjects } = await import('./overview/fleet-overview')
  const tasks = (await localProjects(listRepos)).flatMap((project) => project.tasks)
  const task = chatLinkedTask(tasks, sessionId)
  return task && task.status?.category !== 'done' ? task.key : null
}

async function keyWithin(sessionId: string): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), LOOKUP_MS)
  })
  try {
    return await Promise.race([linkedKey(sessionId).catch(() => null), late])
  } finally {
    clearTimeout(timer)
  }
}

type Sealed = {
  env: Record<string, string>
  envToDelete: string[]
  commandEnv: Record<string, string>
}

/**
 * Names the chat's open task in its agent's environment; without one, drops an `ORCA_TASK` the app
 * inherited, so a chat never takes another chat's task.
 */
export async function withChatTaskEnv<T extends Sealed>(sealed: T, sessionId: string): Promise<T> {
  const key = await keyWithin(sessionId)
  if (key) {
    return {
      ...sealed,
      env: { ...sealed.env, [ORCA_TASK]: key },
      commandEnv: { ...sealed.commandEnv, [ORCA_TASK]: key },
      envToDelete: sealed.envToDelete.filter((name) => name !== ORCA_TASK)
    }
  }
  if (!(ORCA_TASK in sealed.env) && !process.env[ORCA_TASK]) {
    return sealed
  }
  const { [ORCA_TASK]: _dropped, ...env } = sealed.env
  return { ...sealed, env, envToDelete: [...new Set([...sealed.envToDelete, ORCA_TASK])] }
}
