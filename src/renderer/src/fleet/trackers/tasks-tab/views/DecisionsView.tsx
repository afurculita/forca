// Forca fork (FOR-547): the Decisions view: the project's decision log (DecisionsLog) with its
// questions from the project's tasks and its "Decided" notes from memory.
import { useCallback, useMemo } from 'react'
import { Loader2 } from 'lucide-react'
import { askingChat, optionAnswer } from '../../../../../../shared/fleet/trackers/decision-answer'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../shared/fleet/trackers/work-kinds'
import { answerDecision } from '../../sidebar/answer-decision'
import { useTasksTab } from '../tasks-tab-context'
import { tasksTabFeeds, useLoaded } from '../tasks-tab-feeds'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { useTasksTabWidth } from '../use-tasks-tab-width'
import { DecisionsLog } from './DecisionsLog'
import { openChat } from './feed-parts'

/** Chat facts are asked for this many chats at most. */
const CHAT_LIMIT = 100

export function DecisionsView({ projectId, nav }: TasksTabViewProps): React.JSX.Element {
  const { client, scope, reloadScope } = useTasksTab()
  const { narrow } = useTasksTabWidth()
  const feeds = useMemo(() => tasksTabFeeds(client), [client])
  const loadMemory = useCallback(() => feeds.decisions(projectId), [feeds, projectId])
  const memory = useLoaded(loadMemory)

  const tasks = useMemo(
    () => (scope?.tasks ?? []).filter((task) => workKind(task) === 'decision'),
    [scope]
  )
  const sessionKey = useMemo(() => {
    const ids = new Set<string>()
    for (const task of tasks) {
      const asked = task.history?.findLast((event) => event.kind === 'asked')
      const id = (asked?.actor.type === 'agent' ? asked.actor.sessionId : null) ?? askingChat(task)
      if (id) {
        ids.add(id)
      }
    }
    for (const decision of memory.data ?? []) {
      if (decision.sessionId) {
        ids.add(decision.sessionId)
      }
    }
    return [...ids].sort().slice(0, CHAT_LIMIT).join('\n')
  }, [memory.data, tasks])
  const loadChats = useCallback(
    () => feeds.chatFacts(sessionKey ? sessionKey.split('\n') : []),
    [feeds, sessionKey]
  )
  const facts = useLoaded(loadChats)
  const chats = useMemo(
    () => new Map((facts.data ?? []).map((entry) => [entry.sessionId, entry])),
    [facts.data]
  )

  const onAnswer = useCallback(
    async (task: FleetTaskSummary, option: number): Promise<boolean> => {
      const text = task.decision?.options[option]
      if (text === undefined) {
        return false
      }
      const full = await client.get(task.ref).catch(() => null)
      if (!full) {
        return false
      }
      const saved = await answerDecision(
        client,
        full,
        optionAnswer({ id: String(option + 1), text })
      )
      if (saved) {
        reloadScope()
      }
      return saved
    },
    [client, reloadScope]
  )

  if (!scope) {
    return <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />
  }
  return (
    <DecisionsLog
      tasks={tasks}
      goals={scope.goals}
      memory={memory.error ? [] : memory.data}
      chats={chats}
      narrow={narrow}
      onOpenTask={nav.openTask}
      onOpenChat={openChat}
      onAnswer={onAnswer}
    />
  )
}
