import { useState } from 'react'
import '../../browser/sidebar-tabs/active-glass.css'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { SIDEBAR_LIST, SIDEBAR_SECTION_LABEL } from '../../spaces/sidebar-look'
import { TasksTabHead } from './TasksTabHead'
import { TasksTabRowView } from './TasksTabRow'
import type { TasksTabView } from './tasks-tab-nav'

function Frame({ narrow }: { narrow: boolean }): React.JSX.Element {
  const [view, setView] = useState<TasksTabView>('now')
  const [query, setQuery] = useState('')
  return (
    <div className="flex h-64 bg-background text-foreground">
      <div className="w-56 shrink-0 border-e border-border py-2">
        <div className={SIDEBAR_SECTION_LABEL}>Tabs</div>
        <div className={SIDEBAR_LIST}>
          <TasksTabRowView count={3} shown onOpen={() => undefined} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <TasksTabHead
          projectName="forca"
          view={view}
          pageLabel={null}
          counts={{ now: 3, decisions: 2 }}
          query={query}
          canBack
          canForward={false}
          narrow={narrow}
          onView={setView}
          onQuery={setQuery}
          onBack={() => undefined}
          onForward={() => undefined}
          onNew={() => undefined}
        />
        <p className="p-4 text-sm text-muted-foreground">The {view} view.</p>
      </div>
    </div>
  )
}

export const wide = defineFixture({ width: 1100, render: () => <Frame narrow={false} /> })

export const narrow = defineFixture({ width: 760, render: () => <Frame narrow /> })

export const taskPage = defineFixture({
  width: 900,
  render: () => (
    <TasksTabHead
      projectName="forca"
      view="tasks"
      pageLabel="FOR-543"
      counts={{ now: 3, decisions: 2 }}
      query=""
      canBack
      canForward
      narrow={false}
      onView={() => undefined}
      onQuery={() => undefined}
      onBack={() => undefined}
      onForward={() => undefined}
      onNew={() => undefined}
    />
  )
})
