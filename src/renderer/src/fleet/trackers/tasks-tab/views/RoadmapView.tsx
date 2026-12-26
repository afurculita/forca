// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Roadmap"): the project's plans by feature and
// horizon, as a board or a list (saved per project). A narrow pane always shows the list.
import { useMemo } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import type {
  FleetRoadmap,
  RoadmapPlan
} from '../../../../../../shared/fleet/trackers/roadmap-types'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { useTasksTab } from '../tasks-tab-context'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { useTasksTabWidth } from '../use-tasks-tab-width'
import { RoadmapBoard } from './roadmap/RoadmapBoard'
import { RoadmapList } from './roadmap/RoadmapList'
import { NewGoalButton } from './roadmap/NewGoalButton'
import { useRoadmapPrefs, type RoadmapPrefs } from './roadmap/roadmap-layout'
import {
  planSignals,
  roadmapPhaseState,
  roadmapRows,
  statusesByKey,
  type BoardFilter,
  type ListFilter
} from './roadmap/roadmap-model'
import { useRoadmap, type RoadmapMove } from './roadmap/use-roadmap'

export function RoadmapView({ projectId, nav }: TasksTabViewProps): React.JSX.Element {
  const { client, scope } = useTasksTab()
  const { narrow } = useTasksTabWidth()
  const { roadmap, error, move } = useRoadmap(client, projectId)
  const [prefs, setPrefs] = useRoadmapPrefs(projectId)
  if (!roadmap) {
    return error ? (
      <p className="p-4 text-sm text-destructive">{error}</p>
    ) : (
      <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />
    )
  }
  return (
    <RoadmapBody
      roadmap={roadmap}
      tasks={scope?.tasks ?? []}
      prefs={prefs}
      narrow={narrow}
      onPrefs={setPrefs}
      onOpen={nav.openPlan}
      onMove={move}
      newGoal={(kind) => (
        <NewGoalButton
          client={client}
          projectId={projectId}
          kind={kind}
          onCreated={(id) => kind === 'plan' && nav.openPlan(id)}
        />
      )}
    />
  )
}

/** The Roadmap from loaded data; the fixtures render this. */
export function RoadmapBody({
  roadmap,
  tasks,
  prefs,
  narrow,
  onPrefs,
  onOpen,
  onMove,
  newGoal
}: {
  roadmap: FleetRoadmap
  /** The project's tasks, for open decisions and checks and phases in review. */
  tasks: readonly FleetTaskSummary[]
  prefs: RoadmapPrefs
  narrow: boolean
  onPrefs: (change: Partial<RoadmapPrefs>) => void
  onOpen: (goalId: string) => void
  onMove: (move: RoadmapMove) => void
  newGoal: (kind: 'plan' | 'feature') => React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const rows = useMemo(() => roadmapRows(roadmap), [roadmap])
  const signals = useMemo(() => planSignals(tasks), [tasks])
  const statuses = useMemo(() => statusesByKey(tasks), [tasks])
  const phasesOf = (plan: RoadmapPlan) =>
    plan.phases.map((phase) => roadmapPhaseState(phase, statuses))
  const layout = narrow ? 'list' : prefs.layout

  const filters: [string, string][] =
    layout === 'board'
      ? [
          ['all', t('fleet.tasksTab.roadmap.filterAll', 'All')],
          ['decisions', t('fleet.tasksTab.roadmap.filterDecisions', 'Has decisions')],
          ['drafts', t('fleet.tasksTab.roadmap.filterDrafts', 'Drafts')]
        ]
      : [
          ['open', t('fleet.tasksTab.roadmap.filterOpen', 'Open')],
          ['done', t('fleet.tasksTab.roadmap.filterDone', 'Done')],
          ['drafts', t('fleet.tasksTab.roadmap.filterDrafts', 'Drafts')]
        ]
  const setFilter = (value: string): void => {
    if (layout === 'board') {
      const board = (['all', 'decisions', 'drafts'] as const).find((entry) => entry === value)
      if (board) {
        onPrefs({ board: board satisfies BoardFilter })
      }
    } else {
      const list = (['open', 'done', 'drafts'] as const).find((entry) => entry === value)
      if (list) {
        onPrefs({ list: list satisfies ListFilter })
      }
    }
  }
  const empty = roadmap.plans.length === 0 && roadmap.features.length === 0

  return (
    <div className="flex min-w-0 flex-col gap-2.5 px-3.5 py-3" data-forca-roadmap={layout}>
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="chip"
          size="toolbar-compact"
          spacing={1}
          value={layout === 'board' ? prefs.board : prefs.list}
          onValueChange={setFilter}
          aria-label={t('fleet.tasksTab.roadmap.filter', 'Filter plans')}
        >
          {filters.map(([value, label]) => (
            <ToggleGroupItem key={value} value={value}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <span className="flex-1" />
        <LayoutSwitch
          layout={layout}
          narrow={narrow}
          onLayout={(next) => onPrefs({ layout: next })}
        />
        {newGoal('feature')}
        {newGoal('plan')}
      </div>
      {empty ? (
        <p className="p-2 text-sm text-muted-foreground">
          {t('fleet.tasksTab.roadmap.empty', 'No plans or features in this project yet.')}
        </p>
      ) : layout === 'board' ? (
        <RoadmapBoard
          rows={rows}
          filter={prefs.board}
          signals={signals}
          phasesOf={phasesOf}
          onOpen={onOpen}
          onMove={onMove}
        />
      ) : (
        <RoadmapList
          rows={rows}
          filter={prefs.list}
          signals={signals}
          narrow={narrow}
          phasesOf={phasesOf}
          onOpen={onOpen}
        />
      )}
    </div>
  )
}

function LayoutSwitch({
  layout,
  narrow,
  onLayout
}: {
  layout: 'board' | 'list'
  narrow: boolean
  onLayout: (layout: 'board' | 'list') => void
}): React.JSX.Element {
  const t = useTranslate()
  const board = (
    <ToggleGroupItem value="board" disabled={narrow} size="toolbar-compact">
      {t('fleet.tasksTab.roadmap.board', 'Board')}
    </ToggleGroupItem>
  )
  return (
    <ToggleGroup
      type="single"
      variant="segmented-pill"
      value={layout}
      onValueChange={(value) => (value === 'board' || value === 'list') && onLayout(value)}
      aria-label={t('fleet.tasksTab.roadmap.layout', 'Roadmap layout')}
    >
      {narrow ? (
        <Tooltip>
          <TooltipTrigger asChild>
            {/* A disabled button gets no pointer events, so the tooltip sits on a wrapper. */}
            <span tabIndex={0}>{board}</span>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            {t('fleet.tasksTab.roadmap.boardTooNarrow', 'The board needs a wider pane')}
          </TooltipContent>
        </Tooltip>
      ) : (
        board
      )}
      <ToggleGroupItem value="list" size="toolbar-compact">
        {t('fleet.tasksTab.roadmap.list', 'List')}
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
