import { useEffect, useState } from 'react'
import { ArrowLeft, ExternalLink, Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskRef,
  type TaskPatch,
  type TrackerCapability
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { FleetTaskComments } from './FleetTaskComments'
import { FleetTaskCommits } from './FleetTaskCommits'
import { FleetTaskFieldsRow } from './FleetTaskFieldsRow'
import { FleetTaskPlanningRow } from './FleetTaskPlanning'
import { FleetTaskWorkPanel } from '../work/FleetTaskWorkPanel'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'
import { forgetFleetTaskFields, useFleetTaskFields } from './use-fleet-task-fields'
import { FleetTaskSummaryButton, useFleetTaskSummary } from './FleetTaskSummary'
import { StartChatButton } from './StartChatButton'
import { usePageTabAddress } from '../../forca-url/page-tab/page-tab-context'
import { formatForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-format'
import { DecisionAnswerBox } from './DecisionAnswerBox'
import { isOpenDecision } from '../../../../../shared/fleet/trackers/work-kinds'
import { setOpenTaskLink, taskLink } from '../../forca-url/copy-link/task-link'

export function FleetTaskDetail({
  client,
  taskRef,
  capabilities,
  onBack,
  onStart,
  onChanged
}: {
  client: FleetTrackersClient
  taskRef: FleetTaskRef
  capabilities: TrackerCapability[]
  onBack: () => void
  onStart: (task: FleetTask) => void
  onChanged: () => void
}): React.JSX.Element {
  // The loaded task and any error belong to one task link, so opening another never shows them.
  const refKey = fleetTaskUri(taskRef)
  const [loaded, setLoaded] = useState<{ key: string; task: FleetTask } | null>(null)
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null)
  const task = loaded?.key === refKey ? loaded.task : null
  // In a Tasks tab the address names the open task (FOR-430).
  usePageTabAddress(task?.key ? formatForcaUrl({ kind: 'task', key: task.key }) : null)
  const openLink = task ? taskLink(task) : null
  useEffect(() => {
    setOpenTaskLink(openLink)
    return () => setOpenTaskLink(null)
  }, [openLink])
  const error = failure?.key === refKey ? failure.message : null
  const setTask = (next: FleetTask) => setLoaded({ key: refKey, task: next })
  const setError = (message: string | null) =>
    setFailure(message === null ? null : { key: refKey, message })
  const [editingTitle, setEditingTitle] = useState<string | null>(null)
  const [editingBody, setEditingBody] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fields = useFleetTaskFields(client, taskRef.adapter, taskRef.sourceId, capabilities)
  const can = (capability: TrackerCapability) => capabilities.includes(capability)
  const editable = can('update')
  const summary = useFleetTaskSummary(client, task)

  const [reloadKey, setReloadKey] = useState(0)
  useEffect(() => onFleetTasksChanged(() => setReloadKey((key) => key + 1)), [])

  useEffect(() => {
    let live = true
    const key = fleetTaskUri(taskRef)
    client
      .get(taskRef)
      .then((next) => live && setLoaded({ key, task: next }))
      .catch((caught) => live && setFailure({ key, message: errorText(caught) }))
    return () => {
      live = false
    }
  }, [client, taskRef, reloadKey])

  const save = async (patch: TaskPatch): Promise<boolean> => {
    setBusy(true)
    setError(null)
    let ok = false
    try {
      setTask(await client.update(taskRef, patch))
      if (patch.labels || patch.assigneeId !== undefined) {
        forgetFleetTaskFields()
      }
      onChanged()
      ok = true
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
    return ok
  }

  const saveTitle = async (): Promise<void> => {
    const title = editingTitle?.trim()
    if (title && title !== task?.title && !(await save({ title }))) {
      return
    }
    setEditingTitle(null)
  }

  const saveBody = async (): Promise<void> => {
    if (editingBody !== null && (await save({ descriptionMarkdown: editingBody }))) {
      setEditingBody(null)
    }
  }

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-3 overflow-auto">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" aria-label="Back to tasks" onClick={onBack}>
          <ArrowLeft />
          Tasks
        </Button>
        <span className="font-mono text-xs text-muted-foreground">{task?.key}</span>
        <span className="flex-1" />
        {task?.url ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={(event) => task.url && openAppHttpLink(task.url, { event })}
          >
            <ExternalLink />
            Open
          </Button>
        ) : null}
        <FleetTaskSummaryButton
          task={task}
          busy={summary.busy}
          onClick={() => void summary.run()}
        />
        <StartChatButton task={task} />
        <Button size="sm" disabled={!task} onClick={() => task && onStart(task)}>
          <Play />
          Start workspace
        </Button>
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {!task ? (
        error ? null : (
          <p className="text-sm text-muted-foreground">Loading…</p>
        )
      ) : (
        <>
          {editingTitle !== null ? (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void saveTitle()
              }}
            >
              <Input
                autoFocus
                variant="heading"
                value={editingTitle}
                aria-label="Title"
                disabled={busy}
                onChange={(event) => setEditingTitle(event.target.value)}
                onBlur={() => void saveTitle()}
                onKeyDown={(event) => event.key === 'Escape' && setEditingTitle(null)}
              />
            </form>
          ) : (
            <div className="group flex items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{task.title}</h2>
              {editable ? (
                <span className="can-hover:opacity-0 can-hover:group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="xs"
                    aria-label="Edit title"
                    onClick={() => setEditingTitle(task.title)}
                  >
                    <Pencil />
                  </Button>
                </span>
              ) : null}
            </div>
          )}

          <FleetTaskFieldsRow
            task={task}
            fields={fields}
            editable={editable}
            allowNewPeople={taskRef.adapter === 'local'}
            busy={busy}
            onSave={(patch) => void save(patch)}
          />
          {editable && can('planning') ? (
            <FleetTaskPlanningRow
              client={client}
              task={task}
              busy={busy}
              onSave={(patch) => void save(patch)}
            />
          ) : null}

          <FleetTaskWorkPanel task={task} />

          {summary.panel}

          {editingBody !== null ? (
            <div className="space-y-2">
              <Textarea
                autoFocus
                value={editingBody}
                rows={12}
                aria-label="Description"
                onChange={(event) => setEditingBody(event.target.value)}
              />
              <div className="flex gap-2">
                <Button size="sm" disabled={busy} onClick={() => void saveBody()}>
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingBody(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="group relative rounded-md border border-border/50 bg-muted/50 p-4 text-sm">
              {editable ? (
                <span className="absolute right-2 top-2 can-hover:opacity-0 can-hover:group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="xs"
                    aria-label="Edit description"
                    onClick={() => setEditingBody(task.descriptionMarkdown)}
                  >
                    <Pencil />
                    Edit
                  </Button>
                </span>
              ) : null}
              {task.descriptionMarkdown.trim() ? (
                <CommentMarkdownAsync content={task.descriptionMarkdown} />
              ) : (
                <p className="text-muted-foreground">No description.</p>
              )}
            </div>
          )}
          {can('comments') && isOpenDecision(task) ? (
            <DecisionAnswerBox client={client} task={task} onAnswered={onChanged} />
          ) : null}
          {taskRef.adapter === 'local' ? (
            <FleetTaskCommits
              client={client}
              task={task}
              canMarkDone={editable}
              busy={busy}
              onMarkDone={() => void save({ statusId: 'done' })}
            />
          ) : null}
          {can('comments') ? (
            <FleetTaskComments client={client} taskRef={taskRef} canAdd={can('addComment')} />
          ) : null}
        </>
      )}
    </div>
  )
}
