import { MessageSquare } from 'lucide-react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import type {
  FleetTaskSummary,
  TaskStatusCategory
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import type { SidebarGoal } from '../../../../../shared/fleet/trackers/sidebar-work'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import {
  SIDEBAR_COUNT,
  SIDEBAR_GROUP_LABEL,
  SIDEBAR_LIST,
  SIDEBAR_SECTION_LABEL
} from '../../spaces/sidebar-look'
import { SidebarTaskRow } from './SidebarTaskRow'
import { SidebarGoalRow } from './SidebarGoalRow'

function task(
  key: string,
  title: string,
  category: TaskStatusCategory,
  labels: string[] = []
): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: 'forca', id: key },
    key,
    title,
    status: { id: category, label: category, category },
    assignee: null,
    labels,
    priority: null,
    due: null,
    url: null,
    createdAt: null,
    updatedAt: null
  }
}

function goal(id: string, name: string): FleetGoal {
  return {
    id,
    name,
    description: '',
    color: null,
    targetDate: null,
    done: false,
    approval: 'approved',
    planChat: null,
    sentBack: null,
    kind: 'plan',
    projectId: null,
    featureId: null,
    log: [],
    createdAt: '2026-12-01',
    updatedAt: '2026-12-01'
  }
}

function plan(id: string, name: string, done: number, total: number, line?: string): SidebarGoal {
  return {
    goal: goal(id, name),
    progress: { done, total },
    line: line ?? `${done} of ${total} done`,
    phases: [],
    startable: null
  }
}

// The goal rows only use the client for a draft's approval box, which these plans do not have.
const client = {} as FleetTrackersClient
const noop = (): void => {}

const chat = (
  <span className="shrink-0 text-muted-foreground/50">
    <MessageSquare aria-hidden className="size-3" />
  </span>
)

export const work = defineFixture({
  width: 300,
  render: () => (
    <div className="w-[300px] bg-sidebar pb-2 text-sidebar-foreground">
      <div className={SIDEBAR_SECTION_LABEL}>Work</div>
      <div className={SIDEBAR_LIST}>
        <div className={SIDEBAR_GROUP_LABEL}>Now</div>
        <SidebarTaskRow
          task={task('FOR-483', 'Forca Cloud: Orca sign-in with our relay', 'doing')}
          note={chat}
        />
        <SidebarTaskRow
          task={task('FOR-432', 'URLs step 11: back/forward stores URLs', 'doing')}
          note={chat}
        />
        <div className={SIDEBAR_GROUP_LABEL}>
          Needs you <span className={SIDEBAR_COUNT}>21</span>
        </div>
        <div className="flex min-w-0 items-center">
          <div className="min-w-0 flex-1">
            <SidebarTaskRow
              task={task('FOR-12', 'Decide: automations that watch a tracker', 'todo', [
                'decision'
              ])}
              badge
            />
          </div>
          <button
            type="button"
            className="me-1 h-5 shrink-0 rounded px-1.5 text-[11px] text-muted-foreground/80"
          >
            Answer
          </button>
        </div>
        <div className={SIDEBAR_GROUP_LABEL}>
          Plans <span className={SIDEBAR_COUNT}>14</span>
        </div>
        <SidebarGoalRow
          client={client}
          work={plan('g1', 'Forca Cloud', 3, 4)}
          expanded={false}
          onToggle={noop}
          onStart={noop}
        />
        <SidebarGoalRow
          client={client}
          work={plan('g2', 'Artifacts beyond Claude and Codex', 0, 10)}
          expanded={false}
          onToggle={noop}
          onStart={noop}
        />
        <SidebarGoalRow
          client={client}
          work={plan('g3', 'Everything has a URL', 5, 13, '5 of 13 phases · 2 decisions')}
          expanded={false}
          onToggle={noop}
          onStart={noop}
        />
      </div>
      <div className={SIDEBAR_SECTION_LABEL}>Tabs</div>
      <div className={SIDEBAR_LIST}>
        <div className={SIDEBAR_GROUP_LABEL}>Local pages</div>
      </div>
    </div>
  )
})
