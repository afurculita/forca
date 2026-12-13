// Forca fork: the AI summary box on an Asana, Local or Custom task's detail view.
import { useState } from 'react'
import { LoaderCircle, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'

type Summary = { text: string; agentLabel?: string }

// Summaries stay for this app session, until the task changes.
const summaries = new Map<string, Summary>()
const summaryKey = (task: FleetTask) =>
  [task.ref.adapter, task.ref.sourceId, task.ref.id, task.updatedAt ?? ''].join('\u0000')

export function FleetTaskSummaryButton({
  task,
  busy,
  onClick
}: {
  task: FleetTask | null
  busy: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <Button variant="ghost" size="sm" disabled={!task || busy} onClick={onClick}>
      {busy ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
      Summarize
    </Button>
  )
}

export function useFleetTaskSummary(client: FleetTrackersClient, task: FleetTask | null) {
  const [requested, setRequested] = useState<string | null>(null)
  const [running, setRunning] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, setVersion] = useState(0)
  const key = task ? summaryKey(task) : null
  const summary = key && requested === key ? (summaries.get(key) ?? null) : null

  const run = async (): Promise<void> => {
    if (!task || !key) {
      return
    }
    setRequested(key)
    setError(null)
    if (summaries.has(key)) {
      return
    }
    setRunning(key)
    try {
      const result = await client.summarize(task.ref)
      summaries.set(key, { text: result.summary, agentLabel: result.agentLabel })
      setVersion((version) => version + 1)
    } catch (caught) {
      setError(errorText(caught))
    }
    setRunning((current) => (current === key ? null : current))
  }

  const close = (): void => {
    setRequested(null)
    setError(null)
  }

  return {
    busy: running !== null && running === key,
    run,
    panel: (
      <FleetTaskSummaryPanel
        summary={summary}
        error={requested === key ? error : null}
        running={running !== null && running === key}
        onClose={close}
      />
    )
  }
}

function FleetTaskSummaryPanel({
  summary,
  error,
  running,
  onClose
}: {
  summary: Summary | null
  error: string | null
  running: boolean
  onClose: () => void
}): React.JSX.Element | null {
  if (!summary && !error && !running) {
    return null
  }
  return (
    <div className="relative rounded-md border border-border/50 bg-muted/50 p-4 text-sm">
      <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Sparkles className="size-3.5" />
        <span className="flex-1">
          {running
            ? 'Summarizing…'
            : summary?.agentLabel
              ? `AI summary by ${summary.agentLabel}`
              : 'AI summary'}
        </span>
        {running ? null : (
          <Button variant="ghost" size="icon-xs" aria-label="Close summary" onClick={onClose}>
            <X />
          </Button>
        )}
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {summary ? <CommentMarkdownAsync content={summary.text} /> : null}
    </div>
  )
}
