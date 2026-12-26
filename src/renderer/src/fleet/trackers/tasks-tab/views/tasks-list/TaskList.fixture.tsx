import { useState } from 'react'
import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import type { TaskActor } from '../../../../../../../shared/fleet/trackers/task-history'
import { TasksTabHead } from '../../TasksTabHead'
import { SEED_COMMITS, seedGoals, seedTasks } from '../tasks-tab-seed'
import { TaskList } from './TaskList'
import { TasksToolbar, type TaskLayout } from './TasksToolbar'
import { DEFAULT_TASK_LIST_FILTER, phaseNumbers, taskGroups, taskLabels } from './task-list-model'

const agents = new Map<string, TaskActor>([
  ['forca-task:///local/demo-project/12', { type: 'agent', agent: 'claude' }],
  ['forca-task:///local/demo-project/51', { type: 'agent', agent: 'codex' }]
])

function Frame(): React.JSX.Element {
  const [filter, setFilter] = useState(DEFAULT_TASK_LIST_FILTER)
  const [layout, setLayout] = useState<TaskLayout>('list')
  const tasks = seedTasks()
  const groups = taskGroups(tasks, seedGoals(), filter, '')
  return (
    <div className="flex flex-col bg-background text-foreground">
      <TasksTabHead
        projectName="demo"
        view="tasks"
        pageLabel={null}
        counts={{ now: 4, decisions: 2 }}
        query=""
        canBack
        canForward={false}
        narrow={false}
        onView={() => undefined}
        onQuery={() => undefined}
        onBack={() => undefined}
        onForward={() => undefined}
        onNew={() => undefined}
      />
      <div className="flex flex-col gap-2.5 px-4 py-3">
        <TasksToolbar
          filter={filter}
          labels={taskLabels(tasks)}
          layout={layout}
          onFilter={setFilter}
          onLayout={setLayout}
          onNew={() => undefined}
        />
        <TaskList
          groups={groups}
          facts={{ agents, commits: SEED_COMMITS, phaseNumbers: phaseNumbers(tasks) }}
          onOpen={() => undefined}
          emptyText="No tasks match."
        />
      </div>
    </div>
  )
}

export const wide = defineFixture({ width: 1000, render: () => <Frame /> })
