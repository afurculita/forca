import { Kanban, LayoutDashboard, List, ListTree, Plus, RefreshCw } from 'lucide-react'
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
import {
  isTrackerAdapterId,
  type TrackerSource
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { CategoryFilter } from './fleet-task-filters'
import type { FleetTaskBrowser } from './use-fleet-task-browser'

export type FleetTaskView = 'overview' | 'list' | 'board' | 'tree'

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'all', label: 'All' },
  { id: 'done', label: 'Done' }
]

function groupSources(sources: TrackerSource[]): [string, TrackerSource[]][] {
  const groups = new Map<string, TrackerSource[]>()
  for (const source of sources) {
    const key = source.group ?? ''
    groups.set(key, [...(groups.get(key) ?? []), source])
  }
  return [...groups.entries()]
}

export function FleetTaskToolbar({
  browser,
  canCreate,
  onNewTask,
  view,
  onViewChange
}: {
  browser: FleetTaskBrowser
  canCreate: boolean
  onNewTask: () => void
  view: FleetTaskView
  onViewChange: (view: FleetTaskView) => void
}): React.JSX.Element {
  const { trackers, sources, selection, filters } = browser
  return (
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
      {view === 'overview' ? (
        <span className="flex-1" />
      ) : (
        <>
          <Input
            value={filters.text}
            onChange={(event) => browser.setFilters({ text: event.target.value })}
            placeholder="Search tasks"
            className="h-8 min-w-40 flex-1"
            aria-label="Search tasks"
          />
          <div className="flex rounded-md border border-border p-0.5" role="group">
            {CATEGORIES.map((entry) => (
              <Button
                key={entry.id}
                variant={filters.category === entry.id ? 'secondary' : 'ghost'}
                size="xs"
                aria-pressed={filters.category === entry.id}
                onClick={() => browser.setFilters({ category: entry.id })}
              >
                {entry.label}
              </Button>
            ))}
          </div>
          <Button variant="ghost" size="sm" aria-label="Refresh" onClick={browser.reload}>
            <RefreshCw className={cn('size-3.5', browser.loading && 'animate-spin')} />
          </Button>
        </>
      )}
      <FleetViewToggle view={view} onChange={onViewChange} />
      {canCreate ? (
        <Button size="sm" disabled={!selection.sourceId} onClick={onNewTask}>
          <Plus />
          New task
        </Button>
      ) : null}
    </div>
  )
}

/** Overview, list or board; the Tasks page and each goal and project page use it. */
export function FleetViewToggle({
  view,
  onChange,
  tree = false,
  overview = true
}: {
  view: FleetTaskView
  onChange: (view: FleetTaskView) => void
  /** Goal and project pages also offer the tree of where work came from. */
  tree?: boolean
  /** The Tasks tab's Tasks view leaves Overview out: its Now view is that (FOR-543). */
  overview?: boolean
}): React.JSX.Element {
  return (
    <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="View">
      {overview ? (
        <Button
          variant={view === 'overview' ? 'secondary' : 'ghost'}
          size="xs"
          aria-label="Overview"
          aria-pressed={view === 'overview'}
          onClick={() => onChange('overview')}
        >
          <LayoutDashboard />
        </Button>
      ) : null}
      <Button
        variant={view === 'list' ? 'secondary' : 'ghost'}
        size="xs"
        aria-label="List view"
        aria-pressed={view === 'list'}
        onClick={() => onChange('list')}
      >
        <List />
      </Button>
      <Button
        variant={view === 'board' ? 'secondary' : 'ghost'}
        size="xs"
        aria-label="Board view"
        aria-pressed={view === 'board'}
        onClick={() => onChange('board')}
      >
        <Kanban />
      </Button>
      {tree ? (
        <Button
          variant={view === 'tree' ? 'secondary' : 'ghost'}
          size="xs"
          aria-label="Tree view"
          aria-pressed={view === 'tree'}
          onClick={() => onChange('tree')}
        >
          <ListTree />
        </Button>
      ) : null}
    </div>
  )
}
