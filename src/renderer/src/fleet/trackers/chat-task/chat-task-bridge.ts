// Forca fork: how a chat's composer and messages reach its task bar, which knows the chat's host,
// project and task (fleet/plans/tasks-redesign.md, In a chat): `/task`, `#` and Make task.
export type ChatTaskBarHandle = {
  /** `/task <title>`: a follow-up of the chat's task, or a plain task, linked to the chat. */
  makeTask: (title: string) => void
  /** `#` in the composer: the task picker; `insert` gets the chosen key, `cancel` runs on Esc. */
  pickTask: (insert: (key: string) => void, cancel: () => void) => void
}

const bars = new Map<string, ChatTaskBarHandle>()

export function registerChatTaskBar(sessionId: string, handle: ChatTaskBarHandle): () => void {
  bars.set(sessionId, handle)
  return () => {
    if (bars.get(sessionId) === handle) {
      bars.delete(sessionId)
    }
  }
}

export function chatTaskBar(sessionId: string | undefined): ChatTaskBarHandle | undefined {
  return sessionId ? bars.get(sessionId) : undefined
}

/** A task picked with `#`, waiting for the message that names it. */
export type PickedTask = {
  key: string
  /** Title, description and last handoff; the title alone until the rest is read. */
  brief: string
  /** Links the chat to the task, once the message goes. */
  link: () => void
}

const picked = new Map<string, Map<string, PickedTask>>()

export function notePickedTask(sessionId: string, task: PickedTask): void {
  const own = picked.get(sessionId) ?? new Map<string, PickedTask>()
  own.set(task.key, task)
  picked.set(sessionId, own)
}

export function updatePickedBrief(sessionId: string, key: string, brief: string): void {
  const task = picked.get(sessionId)?.get(key)
  if (task) {
    task.brief = brief
  }
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The message as the agent gets it: each `#KEY` picked in this chat puts the task's brief in front,
 * and links the chat to the task. Text without a picked key goes as it is.
 */
export function withForcaTaskContext(sessionId: string, text: string): string {
  const own = picked.get(sessionId)
  if (!own?.size) {
    return text
  }
  const named = [...own.values()].filter((task) =>
    new RegExp(`(^|[^\\w#])#${escaped(task.key)}(?![\\w-])`).test(text)
  )
  if (!named.length) {
    return text
  }
  for (const task of named) {
    own.delete(task.key)
    task.link()
  }
  return [...named.map((task) => task.brief), text].join('\n\n')
}

/** Asked on a chat's root by a message's Make task; the chat's task bar answers. */
export const MAKE_TASK_EVENT = 'forca:chat-make-task'

export type MakeTaskDetail = { text: string }

/** False when the chat has no task bar to make it (a host without tasks). */
export function askMakeTask(from: Element, text: string): boolean {
  const root = from.closest('[data-native-chat-root="true"]')
  if (!root) {
    return false
  }
  const event = new CustomEvent<MakeTaskDetail>(MAKE_TASK_EVENT, {
    detail: { text },
    cancelable: true
  })
  root.dispatchEvent(event)
  return event.defaultPrevented
}
