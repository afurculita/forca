// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Roadmap"): the board. Rows are features,
// columns Now / Next / Later / Done; dragging a plan sets its horizon and its place in the column.
import { useState } from 'react'
import type React from 'react'
import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { GoalHorizon } from '../../../../../../../shared/fleet/trackers/goal-types'
import type {
  RoadmapColumn,
  RoadmapPlan
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { PhaseState } from '../../ui/task-glyphs'
import { useColumnLabel } from '../../ui/plan-pills'
import {
  boardShows,
  HORIZON_COLUMNS,
  ROADMAP_COLUMNS,
  signalsOf,
  type BoardFilter,
  type PlanSignals,
  type RoadmapRow
} from './roadmap-model'
import { PlanCardBody, PlanCardMenu, planCardClass } from './RoadmapPlanCard'
import type { RoadmapMove } from './use-roadmap'

export type RoadmapBoardProps = {
  rows: RoadmapRow[]
  filter: BoardFilter
  signals: Map<string, PlanSignals>
  phasesOf: (plan: RoadmapPlan) => PhaseState[]
  onOpen: (goalId: string) => void
  onMove: (move: RoadmapMove) => void
}

type Place = { rowKey: string; column: RoadmapColumn }

const cellId = (place: Place) => `${place.rowKey}|${place.column}`

const isHorizon = (column: RoadmapColumn): column is GoalHorizon => column !== 'done'

const POINTER = { activationConstraint: { distance: 5 } }

/** Shown names in the Done column before "+n". */
const DONE_SHOWN = 3

function placeOf(data: Record<string, unknown> | undefined): Place | null {
  const rowKey = data?.rowKey
  const column = ROADMAP_COLUMNS.find((entry) => entry === data?.column)
  return typeof rowKey === 'string' && column ? { rowKey, column } : null
}

export function RoadmapBoard(props: RoadmapBoardProps): React.JSX.Element {
  const { rows, filter, signals, phasesOf, onMove } = props
  const t = useTranslate()
  const columnLabel = useColumnLabel()
  const sensors = useSensors(useSensor(PointerSensor, POINTER))
  const [dragged, setDragged] = useState<RoadmapPlan | null>(null)
  const visible = rows
    .map((row) => ({ ...row, shown: row.plans.filter((p) => boardShows(p, filter, signals)) }))
    // Every feature shows with no filter on, so a new one has a row to drop plans in.
    .filter((row) => filter === 'all' || row.shown.length > 0)
  const counts = Object.fromEntries(
    ROADMAP_COLUMNS.map((column) => [
      column,
      visible.reduce((sum, row) => sum + row.shown.filter((p) => p.column === column).length, 0)
    ])
  )

  const onDragEnd = ({ active, over }: DragEndEvent): void => {
    setDragged(null)
    const from = placeOf(active.data.current)
    const to = placeOf(over?.data.current)
    const row = rows.find((entry) => entry.key === from?.rowKey)
    const plan = row?.plans.find((entry) => entry.goal.id === active.id)
    // A plan moves within its own feature's row, into Now, Next or Later.
    if (!over || !from || !to || !row || !plan || to.rowKey !== from.rowKey) {
      return
    }
    const column = to.column
    if (!isHorizon(column)) {
      return
    }
    const cell = row.plans.filter((entry) => entry.column === column)
    const overIndex = cell.findIndex((entry) => entry.goal.id === over.id)
    const index = overIndex !== -1 ? overIndex : cell.length
    const oldIndex = cell.findIndex((entry) => entry.goal.id === plan.goal.id)
    if (column === plan.column && index === oldIndex && plan.pinned) {
      return
    }
    onMove({ plan, horizon: column, into: { cell, index } })
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={({ active }) =>
        setDragged(
          rows.flatMap((row) => row.plans).find((plan) => plan.goal.id === active.id) ?? null
        )
      }
      onDragCancel={() => setDragged(null)}
      onDragEnd={onDragEnd}
    >
      <div className="overflow-hidden rounded-lg border border-border" data-forca-roadmap-board>
        <div className="-me-px -mb-px grid grid-cols-[8.5rem_repeat(3,minmax(0,1fr))_6.5rem]">
          <HeaderCell>{t('fleet.tasksTab.roadmap.feature', 'Feature')}</HeaderCell>
          {ROADMAP_COLUMNS.map((column) => (
            <HeaderCell key={column} count={counts[column]}>
              {columnLabel(column)}
            </HeaderCell>
          ))}
          {visible.map((row) => (
            <BoardRow key={row.key} row={row} shown={row.shown} {...props} />
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {dragged ? (
          <div className={cn(planCardClass(dragged), 'shadow-floating')}>
            <PlanCardBody
              plan={dragged}
              phases={phasesOf(dragged)}
              signals={signalsOf(signals, dragged.goal.id)}
            />
          </div>
        ) : null}
      </DragOverlay>
      {visible.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          {t('fleet.tasksTab.roadmap.noMatch', 'No plans match this filter.')}
        </p>
      ) : null}
    </DndContext>
  )
}

const CELL = 'min-w-0 border-e border-b border-border p-1.5'

function HeaderCell({
  count,
  children
}: {
  count?: number
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div
      className={cn(
        CELL,
        'bg-card px-2 py-1.5 text-2xs font-semibold tracking-wider text-muted-foreground uppercase'
      )}
    >
      {children}
      {count !== undefined ? (
        <span className="ms-1.5 font-medium text-muted-foreground/70 tabular-nums">{count}</span>
      ) : null}
    </div>
  )
}

function BoardRow({
  row,
  shown,
  signals,
  phasesOf,
  onOpen,
  onMove
}: RoadmapBoardProps & { row: RoadmapRow; shown: RoadmapPlan[] }): React.JSX.Element {
  const t = useTranslate()
  const open = row.plans.filter((plan) => plan.column !== 'done').length
  const ideasOnly = row.plans.length > 0 && row.plans.every((plan) => plan.phases.length === 0)
  return (
    <>
      <div className={cn(CELL, 'bg-muted/30 px-2 py-2')}>
        <button
          type="button"
          disabled={!row.feature}
          onClick={() => row.feature && onOpen(row.feature.id)}
          className={cn(
            'block max-w-full truncate text-start text-xs font-semibold',
            row.feature ? 'text-foreground hover:underline' : 'text-muted-foreground'
          )}
        >
          {row.feature?.name ?? t('fleet.tasksTab.roadmap.noFeature', 'No feature')}
        </button>
        <span className="block text-2xs text-muted-foreground">
          {!row.feature && ideasOnly
            ? t('fleet.tasksTab.roadmap.ideasLists', 'ideas lists')
            : open === 1
              ? t('fleet.tasksTab.roadmap.onePlanOpen', '1 plan open')
              : t('fleet.tasksTab.roadmap.plansOpen', '{{count}} plans open', { count: open })}
        </span>
      </div>
      {HORIZON_COLUMNS.map((column) => (
        <BoardCell
          key={column}
          place={{ rowKey: row.key, column }}
          plans={shown.filter((plan) => plan.column === column)}
          signals={signals}
          phasesOf={phasesOf}
          onOpen={onOpen}
          onMove={onMove}
        />
      ))}
      <DoneCell plans={shown.filter((plan) => plan.column === 'done')} onOpen={onOpen} />
    </>
  )
}

function BoardCell({
  place,
  plans,
  signals,
  phasesOf,
  onOpen,
  onMove
}: Pick<RoadmapBoardProps, 'signals' | 'phasesOf' | 'onOpen' | 'onMove'> & {
  place: Place
  plans: RoadmapPlan[]
}): React.JSX.Element {
  const { setNodeRef, isOver } = useDroppable({ id: cellId(place), data: place })
  return (
    <div ref={setNodeRef} className={cn(CELL, isOver && 'bg-accent/50')}>
      <SortableContext
        id={cellId(place)}
        items={plans.map((plan) => plan.goal.id)}
        strategy={verticalListSortingStrategy}
      >
        {plans.map((plan) => (
          <SortableCard
            key={plan.goal.id}
            place={place}
            plan={plan}
            phases={phasesOf(plan)}
            signals={signalsOf(signals, plan.goal.id)}
            onOpen={() => onOpen(plan.goal.id)}
            onMove={(horizon) => onMove({ plan, horizon })}
          />
        ))}
      </SortableContext>
    </div>
  )
}

function SortableCard({
  place,
  plan,
  phases,
  signals,
  onOpen,
  onMove
}: {
  place: Place
  plan: RoadmapPlan
  phases: PhaseState[]
  signals: PlanSignals
  onOpen: () => void
  onMove: (horizon: GoalHorizon | null) => void
}): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: plan.goal.id,
    data: place
  })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={planCardClass(plan, isDragging)}
      data-forca-roadmap-plan={plan.goal.id}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
    >
      <PlanCardBody plan={plan} phases={phases} signals={signals} />
      <PlanCardMenu plan={plan} onOpen={onOpen} onMove={onMove} />
    </div>
  )
}

function DoneCell({
  plans,
  onOpen
}: {
  plans: RoadmapPlan[]
  onOpen: (goalId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [all, setAll] = useState(false)
  const shown = all ? plans : plans.slice(0, DONE_SHOWN)
  return (
    <div className={cn(CELL, 'flex flex-col gap-0.5 text-2xs text-muted-foreground')}>
      {plans.length === 0 ? <span aria-hidden>—</span> : null}
      {shown.map((plan) => (
        <button
          key={plan.goal.id}
          type="button"
          onClick={() => onOpen(plan.goal.id)}
          className="truncate rounded-sm px-1 text-start hover:bg-accent hover:text-foreground"
        >
          {plan.goal.name}
        </button>
      ))}
      {plans.length > shown.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="rounded-sm px-1 text-start hover:bg-accent hover:text-foreground"
          aria-label={t('fleet.tasksTab.roadmap.showDone', 'Show all done plans')}
        >
          +{plans.length - shown.length}
        </button>
      ) : null}
    </div>
  )
}
