// Forca fork (FOR-543): the Tasks row pinned at the top of a workspace's Tabs in the sidebar. It is
// always there, has no close button and does not drag; a click shows the workspace's Tasks tab,
// making it on first use. The count is what waits on you in the workspace's project.
import { useMemo } from 'react'
import { ListTodo } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { needsYouCount } from '../../../../../shared/fleet/trackers/sidebar-work'
import { useOnScreenTabIds } from '../../chat-rooms/use-on-screen-tabs'
import { fleetTrackersClient } from '../fleet-trackers-client'
import { useFleetScope } from '../scope/use-fleet-scope'
import { openTasksTab } from './open-tasks-tab'
import { tasksUnifiedTabId } from './tasks-tab-fixed'

export function TasksTabRowView({
  count,
  shown,
  onOpen
}: {
  count: number
  shown: boolean
  onOpen: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const needsYou = t('fleet.tasksTab.needsYouCount', '{{count}} need you', { count })
  return (
    <div
      data-forca-tasks-tab-row
      data-forca-active-glass={shown}
      aria-current={shown ? 'page' : undefined}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
      style={{ paddingInlineStart: 11 }}
      // The same row as a tab's under Tabs (WorkspaceOpenTabRow); active-glass.css lights it.
      className="group relative flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 text-[13px] text-foreground/85 outline-none hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring"
    >
      <ListTodo aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate">{t('fleet.tasksTab.title', 'Tasks')}</span>
      {count > 0 ? (
        <span
          title={needsYou}
          aria-label={needsYou}
          className="shrink-0 text-2xs tabular-nums text-status-warning-text"
        >
          {count}
        </span>
      ) : null}
    </div>
  )
}

export function TasksTabRow({ worktreeId }: { worktreeId: string }): React.JSX.Element {
  const projectId = getRepoIdFromWorktreeId(worktreeId)
  const target = useWorktreeRuntimeTarget(worktreeId)
  const client = useMemo(() => fleetTrackersClient(target ?? { kind: 'local' }), [target])
  const { data } = useFleetScope(client, { kind: 'project', id: projectId })
  const count = data ? needsYouCount(data.tasks, data.goals, projectId) : 0
  const tabId = useAppStoreFields(['browserTabsByWorktree', 'unifiedTabsByWorktree'], (state) =>
    tasksUnifiedTabId(state, worktreeId)
  )
  const onScreen = useOnScreenTabIds(worktreeId)
  return (
    <TasksTabRowView
      count={count}
      shown={tabId !== null && onScreen.has(tabId)}
      onOpen={() => void openTasksTab()}
    />
  )
}
