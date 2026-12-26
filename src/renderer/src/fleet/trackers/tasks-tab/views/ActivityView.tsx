// Forca fork (FOR-547): the Activity view: the project's history by day (ActivityLog), two weeks at
// first, and two more each time "Show earlier" is pressed.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { errorText } from '../../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../../work/fleet-task-change-events'
import { useTasksTab } from '../tasks-tab-context'
import { tasksTabFeeds, useLoaded } from '../tasks-tab-feeds'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { useTasksTabWidth } from '../use-tasks-tab-width'
import { ActivityLog } from './ActivityLog'

const STEP_DAYS = 14
const CHAT_LIMIT = 100

/** Midnight `days` days ago, so a day is never cut in half. */
function sinceDaysAgo(days: number): string {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1).toISOString()
}

export function ActivityView({ projectId, nav }: TasksTabViewProps): React.JSX.Element {
  const t = useTranslate()
  const { client, scope } = useTasksTab()
  const { narrow } = useTasksTabWidth()
  const feeds = useMemo(() => tasksTabFeeds(client), [client])
  const [reach, setReach] = useState(STEP_DAYS)
  const since = useMemo(() => sinceDaysAgo(reach), [reach])
  const loadActivity = useCallback(
    () => feeds.activity(projectId, since),
    [feeds, projectId, since]
  )
  const activity = useLoaded(loadActivity)
  // The shown days stay while a longer reach loads.
  const [loadedReach, setLoadedReach] = useState(reach)
  useEffect(() => {
    if (activity.data?.since === since || activity.error) {
      setLoadedReach(reach)
    }
  }, [activity.data, activity.error, reach, since])

  const sessionKey = useMemo(() => {
    const ids = new Set<string>()
    for (const day of activity.data?.days ?? []) {
      for (const item of day.items) {
        const chatId = item.kind === 'task-event' ? item.event.actor?.chatId : null
        if (chatId) {
          ids.add(chatId)
        }
      }
    }
    return [...ids].sort().slice(0, CHAT_LIMIT).join('\n')
  }, [activity.data])
  const loadChats = useCallback(
    () => feeds.chatFacts(sessionKey ? sessionKey.split('\n') : []),
    [feeds, sessionKey]
  )
  const facts = useLoaded(loadChats)
  const chats = useMemo(
    () => new Map((facts.data ?? []).map((entry) => [entry.sessionId, entry])),
    [facts.data]
  )

  const onUndoTidy = useCallback(
    async (receiptId: string): Promise<void> => {
      try {
        await client.undoTidy(receiptId)
        notifyFleetTasksChanged()
      } catch (caught) {
        toast.error(t('fleet.tidy.undoFailed', 'Could not undo'), {
          description: errorText(caught)
        })
      }
    },
    [client, t]
  )

  const days = activity.data?.days ?? (activity.error ? [] : null)
  return (
    <>
      {activity.error && !activity.data ? (
        <p className="px-4 pt-3 text-xs text-destructive">{activity.error}</p>
      ) : null}
      <ActivityLog
        days={days}
        commitsNote={activity.data?.commitsNote ?? null}
        tasks={scope?.tasks ?? []}
        goals={scope?.goals ?? []}
        chats={chats}
        narrow={narrow}
        loadingEarlier={loadedReach !== reach}
        onEarlier={() => setReach((value) => value + STEP_DAYS)}
        onOpenTask={nav.openTask}
        onOpenPlan={nav.openPlan}
        onUndoTidy={onUndoTidy}
      />
    </>
  )
}
