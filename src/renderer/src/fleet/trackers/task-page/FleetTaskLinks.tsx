// Forca fork: the task links on a Local task: what it waits on and where it came from
// (fleet/plans/task-projects.md, fleet/plans/work-tracking.md).
import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, CircleHelp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskRef,
  type FleetTaskSummary,
  type WaitsOnTask
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'

function WaitIcon({ wait }: { wait: WaitsOnTask }): React.JSX.Element {
  if (wait.done === true) {
    return <CheckCircle2 className="size-3.5 text-status-success" aria-label="Done" />
  }
  if (wait.done === null) {
    return <CircleHelp className="size-3.5 text-muted-foreground" aria-label="Unknown" />
  }
  return <Circle className="size-3.5 text-status-warning" aria-label="Not done" />
}

const sameRef = (a: FleetTaskRef, b: FleetTaskRef) => fleetTaskUri(a) === fleetTaskUri(b)

export function WaitsOnEditor({
  client,
  task,
  waitsOn,
  disabled,
  onChange
}: {
  client: FleetTrackersClient
  task: FleetTask
  waitsOn: WaitsOnTask[]
  disabled?: boolean
  onChange: (waitsOn: FleetTaskRef[]) => void
}): React.JSX.Element {
  const refs = waitsOn.map((wait) => wait.ref)
  const open = waitsOn.filter((wait) => wait.done !== true).length

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Waits on</span>
        {waitsOn.map((wait) => (
          <span
            key={fleetTaskUri(wait.ref)}
            className="flex max-w-72 items-center gap-1 rounded-md border border-border/60 px-1.5 py-0.5 text-xs"
          >
            <WaitIcon wait={wait} />
            <span className="font-mono text-muted-foreground">{wait.key ?? wait.ref.id}</span>
            <span className="truncate">{wait.title ?? 'Unknown task'}</span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Stop waiting on ${wait.key ?? wait.ref.id}`}
              disabled={disabled}
              onClick={() => onChange(refs.filter((ref) => !sameRef(ref, wait.ref)))}
            >
              <X />
            </Button>
          </span>
        ))}
        <TaskSearchBox
          client={client}
          label="Add a task it waits on"
          placeholder={waitsOn.length ? 'Add…' : 'Nothing. Search a task…'}
          disabled={disabled}
          exclude={(ref) => sameRef(ref, task.ref) || refs.some((other) => sameRef(other, ref))}
          onPick={(ref) => onChange([...refs, ref])}
        />
      </div>
      {open > 0 ? (
        <p className="text-xs text-muted-foreground">
          Blocked until {open === 1 ? 'that task is' : `these ${open} tasks are`} done.
        </p>
      ) : null}
    </div>
  )
}

/** Local tasks in every project whose text matches, for the waits-on picker. */
function useLocalTaskSearch(client: FleetTrackersClient, query: string): FleetTaskSummary[] {
  const [hits, setHits] = useState<FleetTaskSummary[]>([])
  const text = query.trim()
  useEffect(() => {
    if (text.length < 2) {
      setHits([])
      return
    }
    let live = true
    const timer = setTimeout(() => {
      client
        .sources('local')
        .then((sources) =>
          Promise.all(
            sources.slice(0, 20).map((source) =>
              client
                .search('local', { sourceId: source.id, text, limit: 8 })
                .then((page) => page.tasks)
                .catch(() => [])
            )
          )
        )
        .then((pages) => live && setHits(pages.flat().slice(0, 20)))
        .catch(() => live && setHits([]))
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [client, text])
  return hits
}

/** A search box that offers Local tasks from every project; picking one calls `onPick`. */
function TaskSearchBox({
  client,
  label,
  placeholder,
  disabled,
  exclude,
  onPick
}: {
  client: FleetTrackersClient
  label: string
  placeholder: string
  disabled?: boolean
  exclude: (ref: FleetTaskRef) => boolean
  onPick: (ref: FleetTaskRef) => void
}): React.JSX.Element {
  const [query, setQuery] = useState('')
  const offered = useLocalTaskSearch(client, query).filter((hit) => !exclude(hit.ref))
  return (
    <span className="relative">
      <Input
        aria-label={label}
        placeholder={placeholder}
        className="h-7 w-56"
        value={query}
        disabled={disabled}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            setQuery('')
          }
        }}
      />
      {query.trim().length >= 2 && offered.length > 0 ? (
        <span className="scrollbar-sleek absolute left-0 top-8 z-20 flex max-h-60 w-80 flex-col overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-md">
          {offered.map((hit) => (
            <button
              key={fleetTaskUri(hit.ref)}
              type="button"
              className="flex items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-accent"
              onClick={() => {
                setQuery('')
                onPick(hit.ref)
              }}
            >
              <span className="font-mono text-muted-foreground">{hit.key}</span>
              <span className="min-w-0 flex-1 truncate">{hit.title}</span>
              <span className="text-muted-foreground">{hit.status?.label}</span>
            </button>
          ))}
        </span>
      ) : null}
    </span>
  )
}

/** The task this one came from: the phase or task whose work turned it up. */
export function CameFromEditor({
  client,
  task,
  cameFrom,
  disabled,
  onChange
}: {
  client: FleetTrackersClient
  task: FleetTask
  cameFrom: WaitsOnTask | null
  disabled?: boolean
  onChange: (cameFrom: FleetTaskRef | null) => void
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted-foreground">Came from</span>
      {cameFrom ? (
        <span className="flex max-w-72 items-center gap-1 rounded-md border border-border/60 px-1.5 py-0.5 text-xs">
          <WaitIcon wait={cameFrom} />
          <span className="font-mono text-muted-foreground">{cameFrom.key ?? cameFrom.ref.id}</span>
          <span className="truncate">{cameFrom.title ?? 'Unknown task'}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Clear where it came from"
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            <X />
          </Button>
        </span>
      ) : (
        <TaskSearchBox
          client={client}
          label="Set the task it came from"
          placeholder="Nothing. Search a task…"
          disabled={disabled}
          exclude={(ref) => sameRef(ref, task.ref)}
          onPick={onChange}
        />
      )}
    </div>
  )
}
