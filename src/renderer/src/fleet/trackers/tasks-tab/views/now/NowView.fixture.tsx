import { useMemo } from 'react'
import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import { TasksTabHead } from '../../TasksTabHead'
import { TasksTabWidthContext } from '../../use-tasks-tab-width'
import {
  SEED_COMMITS,
  SEED_PROJECT,
  SEED_PULL_REQUESTS,
  seedChats,
  seedGoals,
  seedTasks
} from '../tasks-tab-seed'
import { NowBody, type NowActions } from './NowSections'
import { nowModel } from './now-model'

const actions: NowActions = {
  openTask: () => undefined,
  openPlan: () => undefined,
  openChat: () => undefined,
  answer: async () => true,
  loadSteps: async (task) => task.check?.steps ?? [],
  checkResult: async () => true,
  approve: async () => undefined,
  sendBack: async () => true,
  start: () => undefined
}

// Fixed when the fixture loads, so every render shows the same times.
const NOW = Date.now()

function Frame({ width }: { width: number }): React.JSX.Element {
  const now = NOW
  const model = nowModel({
    projectId: SEED_PROJECT,
    tasks: seedTasks(now),
    goals: seedGoals(),
    chats: seedChats(now),
    commits: SEED_COMMITS,
    pullRequests: SEED_PULL_REQUESTS,
    now
  })
  const narrow = width < 720
  const size = useMemo(() => ({ width, narrow }), [narrow, width])
  return (
    <TasksTabWidthContext.Provider value={size}>
      <div className="flex flex-col bg-background text-foreground">
        <TasksTabHead
          projectName="demo"
          view="now"
          pageLabel={null}
          counts={{ now: model.counts.needYou, decisions: 2 }}
          query=""
          canBack={false}
          canForward={false}
          narrow={narrow}
          onView={() => undefined}
          onQuery={() => undefined}
          onBack={() => undefined}
          onForward={() => undefined}
          onNew={() => undefined}
        />
        <NowBody model={model} actions={actions} worktreeId="demo-worktree" now={now} />
      </div>
    </TasksTabWidthContext.Provider>
  )
}

export const wide = defineFixture({ width: 1000, render: () => <Frame width={1000} /> })

export const narrow = defineFixture({ width: 540, render: () => <Frame width={540} /> })
