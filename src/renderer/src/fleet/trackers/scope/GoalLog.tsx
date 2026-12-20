// Forca fork: a plan's or feature's log, dated notes on how it went, with a box to add one.
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { forgetFleetGoals } from '../task-page/use-fleet-goals'

export function GoalLog({
  client,
  goal
}: {
  client: FleetTrackersClient
  goal: FleetGoal
}): React.JSX.Element {
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const add = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await client.addGoalLog(goal.id, draft)
      // The goals list reloads with the new note in its place by time.
      forgetFleetGoals()
      setDraft('')
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
  }

  return (
    <section className="max-w-xl space-y-2" aria-label="Log">
      <h3 className="text-sm font-medium text-foreground">Log</h3>
      {goal.log.length === 0 ? (
        <p className="text-xs text-muted-foreground">No notes yet.</p>
      ) : null}
      {goal.log.map((entry) => (
        <div
          key={entry.id}
          data-goal-log-entry=""
          className="rounded-md border border-border/50 p-3 text-sm"
        >
          <p className="mb-1 text-xs text-muted-foreground">
            {entry.author} · {entry.createdAt.slice(0, 16).replace('T', ' ')}
          </p>
          <div data-goal-log-body="">
            <CommentMarkdownAsync content={entry.body} />
          </div>
        </div>
      ))}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <Textarea
        value={draft}
        rows={2}
        placeholder="Add a note"
        aria-label="New log note"
        disabled={busy}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button size="sm" disabled={busy || !draft.trim()} onClick={() => void add()}>
        Add note
      </Button>
    </section>
  )
}
