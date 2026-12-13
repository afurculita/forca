import { useEffect, useState } from 'react'
import { ArrowLeft, ExternalLink, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import type {
  FleetTask,
  FleetTaskRef,
  TaskComment,
  TaskStatus,
  TrackerCapability
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'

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
  const [task, setTask] = useState<FleetTask | null>(null)
  const [statuses, setStatuses] = useState<TaskStatus[]>([])
  const [comments, setComments] = useState<TaskComment[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const can = (capability: TrackerCapability) => capabilities.includes(capability)

  useEffect(() => {
    let live = true
    setTask(null)
    setError(null)
    client
      .get(taskRef)
      .then((loaded) => live && setTask(loaded))
      .catch((caught) => live && setError(errorText(caught)))
    if (capabilities.includes('fields')) {
      client
        .fields(taskRef.adapter, taskRef.sourceId)
        .then((fields) => live && setStatuses(fields.statuses))
        .catch(() => undefined)
    }
    if (capabilities.includes('comments')) {
      client
        .comments(taskRef)
        .then((list) => live && setComments(list))
        .catch(() => undefined)
    }
    return () => {
      live = false
    }
  }, [capabilities, client, taskRef])

  const run = async (action: () => Promise<void>): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
  }

  const changeStatus = (statusId: string) =>
    run(async () => {
      setTask(await client.update(taskRef, { statusId }))
      onChanged()
    })

  const addComment = () =>
    run(async () => {
      const added = await client.addComment(taskRef, draft)
      setComments((previous) => [...previous, added])
      setDraft('')
    })

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-3 overflow-auto">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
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
          <h2 className="text-lg font-semibold text-foreground">{task.title}</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {can('update') && statuses.length > 0 ? (
              <Select
                value={task.status?.id ?? ''}
                disabled={busy}
                onValueChange={(value) => void changeStatus(value)}
              >
                <SelectTrigger size="sm" className="w-44" aria-label="Status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status.id} value={status.id}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span>{task.status?.label ?? 'No status'}</span>
            )}
            <span>Assignee: {task.assignee?.name ?? 'nobody'}</span>
            {task.due ? <span>Due {task.due}</span> : null}
            {task.priority ? <span>Priority: {task.priority}</span> : null}
            {task.labels.length > 0 ? <span>Labels: {task.labels.join(', ')}</span> : null}
          </div>
          <div className="rounded-md border border-border/50 bg-muted/50 p-4 text-sm">
            {task.descriptionMarkdown.trim() ? (
              <CommentMarkdownAsync content={task.descriptionMarkdown} />
            ) : (
              <p className="text-muted-foreground">No description.</p>
            )}
          </div>
          {can('comments') ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium text-foreground">Comments</h3>
              {comments.map((comment) => (
                <div key={comment.id} className="rounded-md border border-border/50 p-3 text-sm">
                  <p className="mb-1 text-xs text-muted-foreground">
                    {comment.author} · {comment.createdAt.slice(0, 16).replace('T', ' ')}
                  </p>
                  <CommentMarkdownAsync content={comment.bodyMarkdown} />
                </div>
              ))}
              {can('addComment') ? (
                <div className="space-y-2">
                  <Textarea
                    value={draft}
                    rows={3}
                    placeholder="Add a comment"
                    onChange={(event) => setDraft(event.target.value)}
                  />
                  <Button
                    size="sm"
                    disabled={busy || !draft.trim()}
                    onClick={() => void addComment()}
                  >
                    Comment
                  </Button>
                </div>
              ) : null}
            </section>
          ) : null}
        </>
      )}
    </div>
  )
}
