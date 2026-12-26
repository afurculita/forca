// Forca fork (FOR-543, FOR-545): a task's page inside the Tasks tab: finds the task its key names,
// loads its story and wires the page's actions (fleet/plans/tasks-redesign.md, Task page).
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { statusForEvent } from '../../../../../../shared/fleet/trackers/fleet-auto-status'
import { formatForcaUrl } from '../../../../../../shared/fleet/forca-url/forca-url-format'
import type { FleetTaskRef, TaskPatch } from '../../../../../../shared/fleet/trackers/tracker-types'
import { errorText } from '../../fleet-trackers-client'
import { usePageTabAddress } from '../../../forca-url/page-tab/page-tab-context'
import { setOpenTaskLink, taskLink } from '../../../forca-url/copy-link/task-link'
import { openChatUrl } from '../../../forca-url/forca-url-places'
import { forgetFleetTaskFields, useFleetTaskFields } from '../../task-page/use-fleet-task-fields'
import { useFleetTaskSummary } from '../../task-page/FleetTaskSummary'
import { answerDecision } from '../../sidebar/answer-decision'
import { startPhaseChat } from '../../sidebar/start-phase-chat'
import { notifyFleetTasksChanged } from '../../work/fleet-task-change-events'
import { TaskLivePeek } from '../live/TaskLivePeek'
import { useTasksTab } from '../tasks-tab-context'
import { refOfTaskPageKey } from '../tasks-tab-keys'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { useTasksTabWidth } from '../use-tasks-tab-width'
import { TaskEditPanel } from './task/TaskEditPanel'
import { TaskPageView } from './task/TaskPageView'
import { saveCheckResult } from './task/task-page-rpc'
import { useTaskPageData } from './task/use-task-page-data'

function LoadedTaskPage({
  nav,
  taskRef
}: TasksTabViewProps & { taskRef: FleetTaskRef }): React.JSX.Element {
  const t = useTranslate()
  const { client, startTask, reloadScope, scope, worktreeId } = useTasksTab()
  const { narrow } = useTasksTabWidth()
  const data = useTaskPageData(client, taskRef)
  const { task, setTask } = data
  const fields = useFleetTaskFields(client, taskRef.adapter, taskRef.sourceId, data.capabilities)
  const summary = useFleetTaskSummary(client, task)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  // The tab's address names the open task (FOR-430), and ⌘J copies its link.
  usePageTabAddress(task?.key ? formatForcaUrl({ kind: 'task', key: task.key }) : null)
  const openLink = task ? taskLink(task) : null
  useEffect(() => {
    setOpenTaskLink(openLink)
    return () => setOpenTaskLink(null)
  }, [openLink])

  if (!task) {
    return data.error ? (
      <p className="p-4 text-sm text-destructive">{data.error}</p>
    ) : (
      <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />
    )
  }

  const can = (capability: (typeof data.capabilities)[number]) =>
    data.capabilities.includes(capability)
  const editable = can('update')
  const open = task.status?.category !== 'done'

  const save = async (patch: TaskPatch): Promise<boolean> => {
    setBusy(true)
    setFailure(null)
    const ok = await client.update(taskRef, patch).then(
      (next) => {
        setTask(next)
        if (patch.labels || patch.assigneeId !== undefined) {
          forgetFleetTaskFields()
        }
        reloadScope()
        return true
      },
      (caught: unknown) => {
        setFailure(errorText(caught))
        return false
      }
    )
    setBusy(false)
    return ok
  }

  const changed = () => {
    data.reload()
    reloadScope()
  }

  return (
    <TaskPageView
      task={task}
      comments={data.comments}
      commits={data.commits}
      chats={data.chats}
      scope={scope}
      statuses={fields.statuses}
      narrow={narrow}
      busy={busy}
      summarizing={summary.busy}
      error={failure ?? data.error}
      summaryPanel={summary.panel}
      renderEdit={
        editable
          ? (close) => (
              <TaskEditPanel
                client={client}
                task={task}
                fields={fields}
                planning={can('planning')}
                busy={busy}
                onSave={save}
                onClose={close}
              />
            )
          : undefined
      }
      renderLive={(chat) => (
        <TaskLivePeek sessionId={chat.sessionId} worktreeId={worktreeId} facts={chat} />
      )}
      actions={{
        onOpenPlan: nav.openPlan,
        onOpenTask: nav.openTask,
        onOpenChat: (sessionId) => void openChatUrl(sessionId, null),
        onStart: () => startTask(task),
        onStartWorkspace: open ? () => startTask(task) : null,
        onStartChild:
          open && taskRef.adapter === 'local'
            ? () =>
                void startPhaseChat({
                  target: client.target,
                  worktreeId,
                  ref: taskRef,
                  source: 'task_page'
                })
            : null,
        onSummarize: () => void summary.run(),
        onStatus: editable ? (statusId) => void save({ statusId }) : null,
        onFinish: () =>
          void save({ statusId: statusForEvent('done', fields.statuses)?.id ?? 'done' }),
        onCopyLink: () =>
          void window.api.ui
            .writeClipboardText(taskLink(task))
            .then(() => toast.success(t('fleet.taskPage.linkCopied', 'Link copied'))),
        onOpenUrl: task.url ? () => task.url && openAppHttpLink(task.url, {}) : null,
        onAnswer: async (text) => {
          const saved = await answerDecision(client, task, text)
          if (saved) {
            changed()
          }
          return saved
        },
        onCheck: (outcome, note) =>
          saveCheckResult(client, taskRef, outcome, note).then(
            (next) => {
              setTask(next)
              notifyFleetTasksChanged()
              reloadScope()
              return true
            },
            (caught: unknown) => {
              toast.error(
                t('fleet.check.saveFailedError', 'Could not save the result: {{error}}', {
                  error: errorText(caught)
                })
              )
              return false
            }
          ),
        onComment: can('addComment')
          ? (body) =>
              client.addComment(taskRef, body).then(
                (added) => {
                  data.setComments((list) => [...list, added])
                  data.reload()
                  return true
                },
                (caught: unknown) => {
                  setFailure(errorText(caught))
                  return false
                }
              )
          : null
      }}
    />
  )
}

export function TaskPage({
  projectId,
  nav,
  taskKey
}: TasksTabViewProps & { taskKey: string }): React.JSX.Element {
  const t = useTranslate()
  const [found, setFound] = useState<{ key: string; ref: FleetTaskRef | null } | null>(null)
  const ref = found?.key === taskKey ? found.ref : undefined

  useEffect(() => {
    let live = true
    void refOfTaskPageKey(taskKey).then((next) => live && setFound({ key: taskKey, ref: next }))
    return () => {
      live = false
    }
  }, [taskKey])

  if (ref === undefined) {
    return <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />
  }
  if (ref === null) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {t('fleet.tasksTab.taskGone', 'No task {{key}} in this project.', { key: taskKey })}
      </p>
    )
  }
  return <LoadedTaskPage projectId={projectId} nav={nav} taskRef={ref} />
}
