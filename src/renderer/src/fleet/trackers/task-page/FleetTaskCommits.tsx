// Forca fork: a Local task's commits, found by the `Task: <KEY>` lines in their messages, and a way
// to mark the task done once its work is committed (fleet/plans/work-tracking.md, phase D).
import { useEffect, useState } from 'react'
import { Check, Copy, GitCommitHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { fleetTaskUri, type FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import type { TaskCommits } from '../../../../../shared/fleet/trackers/task-commits'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'

export function FleetTaskCommits({
  client,
  task,
  canMarkDone,
  busy,
  onMarkDone
}: {
  client: FleetTrackersClient
  task: FleetTask
  canMarkDone: boolean
  busy: boolean
  onMarkDone: () => void
}): React.JSX.Element {
  const uri = fleetTaskUri(task.ref)
  // The list belongs to one task, so opening another never shows the last one's commits.
  const [found, setFound] = useState<{ uri: string; commits: TaskCommits } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const ref = task.ref

  useEffect(() => {
    let live = true
    setError(null)
    client
      .commits(ref)
      .then((commits) => live && setFound({ uri: fleetTaskUri(ref), commits }))
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, ref])

  const commits = found?.uri === uri ? found.commits : null
  const onHead = commits?.commits.filter((commit) => commit.branch === null) ?? []
  const open = task.status?.category !== 'done'
  const copy = (hash: string): void => {
    void window.api.ui.writeClipboardText(hash).then(() => setCopied(hash))
  }

  return (
    <section className="space-y-2" aria-label="Commits">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-medium text-foreground">Commits</h3>
        {commits?.commits.length ? (
          <span className="text-xs text-muted-foreground">{commits.commits.length}</span>
        ) : null}
        <span className="flex-1" />
        {canMarkDone && open && onHead.length ? (
          <Button size="xs" variant="outline" disabled={busy} onClick={onMarkDone}>
            <Check />
            Mark done
          </Button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {commits?.note ? <p className="text-xs text-muted-foreground">{commits.note}</p> : null}
      {commits && !commits.note && commits.commits.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No commits yet. A commit lists here when its message has a line{' '}
          <code className="font-mono">Task: {task.key}</code>.
        </p>
      ) : null}
      {commits?.commits.length ? (
        <ul className="divide-y divide-border/50 rounded-md border border-border/50 bg-muted/30">
          {commits.commits.map((commit) => (
            <li key={commit.hash} className="flex items-center gap-2 px-3 py-1.5 text-sm">
              <GitCommitHorizontal className="size-4 shrink-0 text-muted-foreground" />
              <button
                type="button"
                className="flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
                title="Copy the full hash"
                onClick={() => copy(commit.hash)}
              >
                {commit.shortHash}
                {copied === commit.hash ? (
                  <Check className="size-3" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
              <span className="min-w-0 flex-1 truncate text-foreground" title={commit.subject}>
                {commit.subject}
              </span>
              {commit.branch ? (
                <Badge variant="outline" title="Not on the checked-out branch yet">
                  {commit.branch}
                </Badge>
              ) : null}
              <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
                {commit.author} · {commit.date.slice(0, 10)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
