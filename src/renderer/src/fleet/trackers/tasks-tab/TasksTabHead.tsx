// Forca fork (FOR-543): the Tasks tab's head: back and forward with where you are, then "Tasks"
// with the project's name, the view pills, search (`/`) and New (fleet/plans/tasks-redesign.md,
// "Tab layout").
import type React from 'react'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { TASKS_TAB_VIEWS, isTasksTabView, type TasksTabView } from './tasks-tab-nav'

export type TasksTabCounts = { now: number; decisions: number }

const VIEW_LABELS: Record<TasksTabView, [key: string, fallback: string]> = {
  now: ['fleet.tasksTab.view.now', 'Now'],
  roadmap: ['fleet.tasksTab.view.roadmap', 'Roadmap'],
  tasks: ['fleet.tasksTab.view.tasks', 'Tasks'],
  decisions: ['fleet.tasksTab.view.decisions', 'Decisions'],
  activity: ['fleet.tasksTab.view.activity', 'Activity']
}

/** Counts show only where they ask for action: Now (things that need you), Decisions (open). */
function countOf(view: TasksTabView, counts: TasksTabCounts): number {
  return view === 'now' ? counts.now : view === 'decisions' ? counts.decisions : 0
}

export function TasksTabHead({
  projectName,
  view,
  pageLabel,
  counts,
  query,
  canBack,
  canForward,
  narrow,
  searchRef,
  onView,
  onQuery,
  onBack,
  onForward,
  onNew
}: {
  projectName: string
  /** The view the pills light; null while a page is open over it. */
  view: TasksTabView
  /** The open page's name for the crumb ("FOR-12", a plan's name); null on a view. */
  pageLabel: string | null
  counts: TasksTabCounts
  query: string
  canBack: boolean
  canForward: boolean
  narrow: boolean
  searchRef?: React.Ref<HTMLInputElement>
  onView: (view: TasksTabView) => void
  onQuery: (query: string) => void
  onBack: () => void
  onForward: () => void
  onNew: (() => void) | null
}): React.JSX.Element {
  const t = useTranslate()
  const [labelKey, labelFallback] = VIEW_LABELS[view]
  return (
    <div className="flex shrink-0 flex-col border-b border-border" data-forca-tasks-tab-head>
      <div className="flex h-7 items-center gap-1 px-2 text-xs text-muted-foreground">
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={!canBack}
          onClick={onBack}
          aria-label={t('fleet.tasksTab.back', 'Back')}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={!canForward}
          onClick={onForward}
          aria-label={t('fleet.tasksTab.forward', 'Forward')}
        >
          <ChevronRight />
        </Button>
        <span className="ms-1 min-w-0 truncate">
          {t('fleet.tasksTab.title', 'Tasks')}
          <span aria-hidden className="mx-1 text-muted-foreground/60">
            ›
          </span>
          {pageLabel ?? t(labelKey, labelFallback)}
        </span>
      </div>
      <div className={cn('flex items-center gap-2.5 px-3.5 py-2', narrow && 'flex-wrap gap-y-2')}>
        <span className="flex min-w-0 shrink-0 items-baseline gap-1.5">
          <span className="text-sm font-semibold text-foreground">
            {t('fleet.tasksTab.title', 'Tasks')}
          </span>
          <span className="truncate text-xs text-muted-foreground">{projectName}</span>
        </span>
        {/* While a page is open no pill is lit, so its view's pill goes back to the view. */}
        <Tabs
          value={pageLabel ? '' : view}
          onValueChange={(next) => isTasksTabView(next) && onView(next)}
        >
          <TabsList size="sm" aria-label={t('fleet.tasksTab.views', 'Tasks views')}>
            {TASKS_TAB_VIEWS.map((entry) => {
              const [key, fallback] = VIEW_LABELS[entry]
              const count = countOf(entry, counts)
              return (
                <TabsTrigger key={entry} value={entry} className="px-2 text-xs">
                  {t(key, fallback)}
                  {count > 0 ? (
                    <span className="text-2xs tabular-nums text-status-warning-text">{count}</span>
                  ) : null}
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>
        <span className="flex-1" />
        <label className="relative flex w-44 shrink-0 items-center">
          <Search
            aria-hidden
            className="pointer-events-none absolute start-2 size-3.5 text-muted-foreground"
          />
          <Input
            ref={searchRef}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.currentTarget.blur()
              }
            }}
            placeholder={t('fleet.tasksTab.search', 'Search')}
            aria-label={t('fleet.tasksTab.searchTasks', 'Search tasks')}
            className="h-7 ps-7 pe-8 text-xs"
          />
          <ShortcutKeyCombo
            keys={['/']}
            size="compact"
            className="pointer-events-none absolute end-1.5"
          />
        </label>
        {onNew ? (
          <Button size="sm" variant="outline" onClick={onNew}>
            <Plus />
            {t('fleet.tasksTab.new', 'New')}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
