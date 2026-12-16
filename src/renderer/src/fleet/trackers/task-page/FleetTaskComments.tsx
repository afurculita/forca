import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { FleetTaskRef, TaskComment } from '../../../../../shared/fleet/trackers/tracker-types'
import { markedHandoff } from '../../../../../shared/fleet/trackers/phase-start'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'

export function FleetTaskComments({
  client,
  taskRef,
  canAdd
}: {
  client: FleetTrackersClient
  taskRef: FleetTaskRef
  canAdd: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [comments, setComments] = useState<TaskComment[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    setComments([])
    client
      .comments(taskRef)
      .then((list) => live && setComments(list))
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, taskRef])

  const add = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const added = await client.addComment(taskRef, draft)
      setComments((previous) => [...previous, added])
      setDraft('')
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
  }

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium text-foreground">Comments</h3>
      {comments.length === 0 ? <p className="text-xs text-muted-foreground">No comments.</p> : null}
      {comments.map((comment) => {
        // A phase's handoff note, which the next phase's chat reads (work-in-forca.md, phase D).
        const handoff = markedHandoff([comment])
        return (
          <div
            key={comment.id}
            data-forca-handoff={handoff ? '' : undefined}
            className={cn(
              'rounded-md border p-3 text-sm',
              handoff ? 'border-primary/40 bg-primary/5' : 'border-border/50'
            )}
          >
            <p className="mb-1 text-xs text-muted-foreground">
              {handoff ? (
                <span className="me-1.5 font-medium text-foreground">
                  {t('fleet.handoff.label', 'Handoff note')}
                </span>
              ) : null}
              {comment.author} · {comment.createdAt.slice(0, 16).replace('T', ' ')}
            </p>
            <CommentMarkdownAsync content={handoff ?? comment.bodyMarkdown} />
          </div>
        )
      })}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {canAdd ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            rows={3}
            placeholder="Add a comment"
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button size="sm" disabled={busy || !draft.trim()} onClick={() => void add()}>
            Comment
          </Button>
        </div>
      ) : null}
    </section>
  )
}
