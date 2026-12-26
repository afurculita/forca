import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import type {
  FleetTask,
  TaskComment
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import { TaskLivePeekView } from '../../live/TaskLivePeekView'
import { TaskPageView, type TaskPageActions } from './TaskPageView'
import { TaskStory } from './TaskStory'
import { madeFrom, planFacts } from './task-page-model'
import { buildStory } from './task-story'
import {
  at,
  check,
  commit,
  commits,
  COMMENTS,
  LIVE_CHAT,
  openDecision,
  PHASE1_CHATS,
  PHASE1_COMMITS,
  phase1,
  phase2,
  SCOPE,
  STATUSES
} from './task-page-fixture-data'

const noop = () => undefined
const yes = () => Promise.resolve(true)
const ACTIONS: TaskPageActions = {
  onOpenPlan: noop,
  onOpenTask: noop,
  onOpenChat: noop,
  onStart: noop,
  onFinish: noop,
  onStartWorkspace: noop,
  onStartChild: noop,
  onSummarize: noop,
  onStatus: noop,
  onCopyLink: noop,
  onOpenUrl: null,
  onAnswer: yes,
  onCheck: yes,
  onComment: yes
}

function LivePeek() {
  return (
    <TaskLivePeekView
      stopping={false}
      onSend={yes}
      onOpen={noop}
      onStop={noop}
      data={{
        title: LIVE_CHAT.title,
        agent: 'claude',
        now: 'Drawing the queued edits as rows under the sync status.',
        files: {
          count: 4,
          added: 188,
          removed: 23,
          paths: ['QueueList.tsx', 'sync-queue.ts', 'SyncStatus.tsx']
        },
        workers: [
          { id: 'w1', title: 'Find where sync status renders', agent: 'claude', state: 'done' },
          { id: 'w2', title: 'Write the queue row styles', agent: 'codex', state: 'working' }
        ],
        tail: [
          { id: 't1', kind: 'user', text: 'Show each queued edit with its time.' },
          {
            id: 't2',
            kind: 'assistant',
            text: 'I will add a list under the sync status, newest first.'
          },
          { id: 't3', kind: 'tool', text: 'Read src/sync/SyncStatus.tsx' },
          { id: 't4', kind: 'tool', text: 'Edited src/sync/QueueList.tsx' },
          {
            id: 't5',
            kind: 'assistant',
            text: 'The list renders. Next I add the empty state and a retry button.'
          }
        ],
        loading: false,
        waitingFor: null
      }}
    />
  )
}

type Seed = {
  task: FleetTask
  comments?: TaskComment[]
  commits?: TaskCommits | null
  chats?: ChatFacts[]
}

function Page({ seed, narrow }: { seed: Seed; narrow: boolean }) {
  return (
    <div className="bg-background text-foreground">
      <TaskPageView
        task={seed.task}
        comments={seed.comments ?? []}
        commits={seed.commits ?? null}
        chats={seed.chats ?? []}
        scope={SCOPE}
        statuses={STATUSES}
        narrow={narrow}
        busy={false}
        summarizing={false}
        error={null}
        renderLive={() => <LivePeek />}
        actions={ACTIONS}
      />
    </div>
  )
}

const DONE: Seed = {
  task: phase1,
  comments: COMMENTS,
  commits: PHASE1_COMMITS,
  chats: PHASE1_CHATS
}
const RUNNING: Seed = {
  task: phase2,
  commits: commits([commit('f02a6b1', 'feat(sync): list queued edits', at(12, 50), 140, 8)]),
  chats: [LIVE_CHAT]
}
const DECISION: Seed = { task: openDecision, chats: [LIVE_CHAT] }
const CHECK: Seed = { task: check }

const WIDE = 1100
const NARROW = 600

export const doneWide = defineFixture({
  width: WIDE,
  render: () => <Page seed={DONE} narrow={false} />
})
export const doneNarrow = defineFixture({
  width: NARROW,
  render: () => <Page seed={DONE} narrow />
})
export const runningWide = defineFixture({
  width: WIDE,
  render: () => <Page seed={RUNNING} narrow={false} />
})
export const runningNarrow = defineFixture({
  width: NARROW,
  render: () => <Page seed={RUNNING} narrow />
})
export const decisionWide = defineFixture({
  width: WIDE,
  render: () => <Page seed={DECISION} narrow={false} />
})
export const decisionNarrow = defineFixture({
  width: NARROW,
  render: () => <Page seed={DECISION} narrow />
})
export const checkWide = defineFixture({
  width: WIDE,
  render: () => <Page seed={CHECK} narrow={false} />
})
export const checkNarrow = defineFixture({
  width: NARROW,
  render: () => <Page seed={CHECK} narrow />
})
export const livePeek = defineFixture({ width: 560, render: () => <LivePeek /> })

// The page is taller than the shot's 900 px viewport; this shows the whole done story.
export const doneStory = defineFixture({
  width: 760,
  render: () => (
    <div className="bg-background p-4 text-foreground">
      <TaskStory
        entries={buildStory({
          task: phase1,
          comments: COMMENTS,
          commits: PHASE1_COMMITS.commits,
          chats: PHASE1_CHATS,
          children: madeFrom(phase1, SCOPE)
        })}
        ctx={{
          statuses: STATUSES,
          goals: SCOPE.goals,
          plan: planFacts(phase1, SCOPE),
          onOpenTask: noop,
          onOpenChat: noop
        }}
        onComment={yes}
      />
    </div>
  )
})
