// Forca fork: the Tasks view's toolbar: Open / Done / All, Kind, Label, Group, List or Board, and
// + Task (fleet/plans/tasks-redesign.md, "Tasks"; mockup screen 4).
import type React from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useTranslate } from '@/i18n/use-translate'
import {
  TASK_GROUPINGS,
  TASK_SHOWS,
  type TaskGrouping,
  type TaskKindFilter,
  type TaskListFilter,
  type TaskShow
} from './task-list-model'

export type TaskLayout = 'list' | 'board'

const ALL = '__all__'

type T = ReturnType<typeof useTranslate>

const showLabel = (t: T, show: TaskShow): string =>
  show === 'open'
    ? t('fleet.tasksList.open', 'Open')
    : show === 'done'
      ? t('fleet.tasksList.done', 'Done')
      : t('fleet.tasksList.all', 'All')

const groupLabel = (t: T, group: TaskGrouping): string =>
  group === 'plan'
    ? t('fleet.tasksList.group.plan', 'Plan')
    : group === 'status'
      ? t('fleet.tasksList.group.status', 'Status')
      : group === 'feature'
        ? t('fleet.tasksList.group.feature', 'Feature')
        : t('fleet.tasksList.group.none', 'None')

const KIND_FILTERS: TaskKindFilter[] = ['phase', 'decision', 'verify', 'follow-up', 'plain']

const kindLabel = (t: T, kind: TaskKindFilter): string =>
  kind === 'phase'
    ? t('fleet.tasksList.kind.phase', 'Phase')
    : kind === 'decision'
      ? t('fleet.tasksList.kind.decision', 'Decision')
      : kind === 'verify'
        ? t('fleet.tasksList.kind.check', 'Check')
        : kind === 'follow-up'
          ? t('fleet.tasksList.kind.followUp', 'Follow-up')
          : t('fleet.tasksList.kind.plain', 'Plain task')

function Picker({
  label,
  value,
  options,
  onChange
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}): React.JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="xs" variant="outline" className="text-muted-foreground">
          {label}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function TasksToolbar({
  filter,
  labels,
  layout,
  onFilter,
  onLayout,
  onNew
}: {
  filter: TaskListFilter
  labels: string[]
  layout: TaskLayout
  onFilter: (next: TaskListFilter) => void
  onLayout: (layout: TaskLayout) => void
  onNew: (() => void) | null
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div data-forca-tasks-toolbar className="flex flex-wrap items-center gap-2">
      {layout === 'list' ? (
        <>
          <Tabs
            value={filter.show}
            onValueChange={(next) => {
              const show = TASK_SHOWS.find((entry) => entry === next)
              if (show) {
                onFilter({ ...filter, show })
              }
            }}
          >
            <TabsList size="sm" aria-label={t('fleet.tasksList.show', 'Show')}>
              {TASK_SHOWS.map((show) => (
                <TabsTrigger key={show} value={show} className="px-2 text-xs">
                  {showLabel(t, show)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Picker
            label={
              filter.kind ? kindLabel(t, filter.kind) : t('fleet.tasksList.kindPicker', 'Kind')
            }
            value={filter.kind ?? ALL}
            options={[
              { value: ALL, label: t('fleet.tasksList.allKinds', 'All kinds') },
              ...KIND_FILTERS.map((kind) => ({ value: kind, label: kindLabel(t, kind) }))
            ]}
            onChange={(value) =>
              onFilter({ ...filter, kind: KIND_FILTERS.find((kind) => kind === value) ?? null })
            }
          />
          <Picker
            label={filter.label ?? t('fleet.tasksList.labelPicker', 'Label')}
            value={filter.label ?? ALL}
            options={[
              { value: ALL, label: t('fleet.tasksList.allLabels', 'All labels') },
              ...labels.map((label) => ({ value: label, label }))
            ]}
            onChange={(value) => onFilter({ ...filter, label: value === ALL ? null : value })}
          />
          <Picker
            label={t('fleet.tasksList.groupPicker', 'Group: {{group}}', {
              group: groupLabel(t, filter.group)
            })}
            value={filter.group}
            options={TASK_GROUPINGS.map((group) => ({ value: group, label: groupLabel(t, group) }))}
            onChange={(value) =>
              onFilter({
                ...filter,
                group: TASK_GROUPINGS.find((group) => group === value) ?? filter.group
              })
            }
          />
        </>
      ) : null}
      <span className="flex-1" />
      <Tabs value={layout} onValueChange={(next) => onLayout(next === 'board' ? 'board' : 'list')}>
        <TabsList size="sm" aria-label={t('fleet.tasksList.layout', 'Layout')}>
          <TabsTrigger value="list" className="px-2 text-xs">
            {t('fleet.tasksList.list', 'List')}
          </TabsTrigger>
          <TabsTrigger value="board" className="px-2 text-xs">
            {t('fleet.tasksList.board', 'Board')}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      {onNew ? (
        <Button size="xs" variant="outline" onClick={onNew}>
          <Plus />
          {t('fleet.tasksList.newTask', 'Task')}
        </Button>
      ) : null}
    </div>
  )
}
