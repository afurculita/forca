import { Play, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { cn } from '@/lib/class-names'
import type {
  FleetTaskSummary,
  TrackerSource,
  TaskStatusCategory
} from '../../../../../shared/fleet/trackers/tracker-types'
import { isTrackerAdapterId } from '../../../../../shared/fleet/trackers/tracker-types'
import type { CategoryFilter, FleetTaskBrowser } from './use-fleet-task-browser'

const FILTERS: { id: CategoryFilter; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'all', label: 'All' },
  { id: 'done', label: 'Done' }
]

export const CATEGORY_DOT: Record<TaskStatusCategory, string> = {
  todo: 'bg-muted-foreground/50',
  doing: 'bg-status-warning',
  done: 'bg-status-success'
}

function groupSources(sources: TrackerSource[]): [string, TrackerSource[]][] {
  const groups = new Map<string, TrackerSource[]>()
  for (const source of sources) {
    const key = source.group ?? ''
    groups.set(key, [...(groups.get(key) ?? []), source])
  }
  return [...groups.entries()]
}

export function FleetTaskList({
  browser,
  onOpen,
  onStart
}: {
  browser: FleetTaskBrowser
  onOpen: (task: FleetTaskSummary) => void
  onStart: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const { trackers, sources, selection } = browser
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={selection.adapter ?? ''}
          onValueChange={(value) => isTrackerAdapterId(value) && browser.selectTracker(value)}
        >
          <SelectTrigger size="sm" className="w-40" aria-label="Tracker">
            <SelectValue placeholder="Tracker" />
          </SelectTrigger>
          <SelectContent>
            {trackers.map((tracker) => (
              <SelectItem key={tracker.id} value={tracker.id}>
                {tracker.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selection.sourceId ?? ''} onValueChange={browser.selectSource}>
          <SelectTrigger size="sm" className="w-56" aria-label="Project">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            {groupSources(sources).map(([group, entries]) => (
              <SelectGroup key={group}>
                {group ? <SelectLabel>{group}</SelectLabel> : null}
                {entries.map((source) => (
                  <SelectItem key={source.id} value={source.id}>
                    {source.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={browser.text}
          onChange={(event) => browser.setText(event.target.value)}
          placeholder="Search tasks"
          className="h-8 min-w-40 flex-1"
          aria-label="Search tasks"
        />
        <div className="flex rounded-md border border-border p-0.5" role="group">
          {FILTERS.map((entry) => (
            <Button
              key={entry.id}
              variant={browser.filter === entry.id ? 'secondary' : 'ghost'}
              size="xs"
              aria-pressed={browser.filter === entry.id}
              onClick={() => browser.setFilter(entry.id)}
            >
              {entry.label}
            </Button>
          ))}
        </div>
        <Button variant="ghost" size="sm" aria-label="Refresh" onClick={browser.reload}>
          <RefreshCw className={cn('size-3.5', browser.loading && 'animate-spin')} />
        </Button>
      </div>

      {browser.error ? <p className="text-xs text-destructive">{browser.error}</p> : null}

      <div className="scrollbar-sleek min-h-0 flex-1 overflow-auto rounded-md border border-border/50 bg-muted/50">
        {browser.tasks.length === 0 && !browser.loading ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {trackers.length === 0
              ? 'No tracker is ready. Set one up in Settings → Integrations → More task trackers.'
              : 'No tasks here.'}
          </p>
        ) : (
          <ul className="divide-y divide-border/50">
            {browser.tasks.map((task) => (
              <li
                key={`${task.ref.adapter}:${task.ref.sourceId}:${task.ref.id}`}
                className="group flex items-center gap-3 px-3 py-2 hover:bg-accent/40"
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  onClick={() => onOpen(task)}
                >
                  <span
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      CATEGORY_DOT[task.status?.category ?? 'todo']
                    )}
                    title={task.status?.label}
                  />
                  <span className="w-24 shrink-0 truncate font-mono text-xs text-muted-foreground">
                    {task.key}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {task.title}
                  </span>
                  <span className="hidden w-28 shrink-0 truncate text-xs text-muted-foreground sm:block">
                    {task.status?.label ?? ''}
                  </span>
                  <span className="hidden w-28 shrink-0 truncate text-xs text-muted-foreground md:block">
                    {task.assignee?.name ?? ''}
                  </span>
                </button>
                <span className="can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100">
                  <Button variant="outline" size="xs" onClick={() => onStart(task)}>
                    <Play />
                    Start
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {browser.hasMore ? (
          <div className="p-2 text-center">
            <Button variant="ghost" size="sm" disabled={browser.loading} onClick={browser.loadMore}>
              Load more
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
