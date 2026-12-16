import { defineFixture } from '../../component-fixtures/component-fixture'
import type {
  SessionRecapFacts,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { SessionRecapStripView } from './SessionRecapStrip'
import { SessionRecapPeekCard } from './ForcaSessionRecapPeek'
import type { SessionRecapFooterProps } from './SessionRecapFooter'
import { SessionRecapPanel, type SessionRecapPanelTab } from './SessionRecapPanel'
import { SessionRecapChatRow } from './SessionRecapChatRow'
import { sessionRecapChatText } from '../../../../shared/fleet/session-recap/session-recap-chat-row'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'

const facts: SessionRecapFacts = {
  files: [
    { path: 'src/auth/redirect.ts', added: 48, removed: 12, deleted: false, agents: ['main'] },
    { path: 'src/auth/session-guard.ts', added: 21, removed: 9, deleted: false, agents: ['main'] },
    { path: 'src/auth/redirect.test.ts', added: 62, removed: 0, deleted: false, agents: ['t1'] },
    { path: 'src/routes/login.tsx', added: 6, removed: 4, deleted: false, agents: ['main', 't1'] },
    { path: 'src/lib/url.ts', added: 0, removed: 10, deleted: true, agents: ['main'] }
  ],
  added: 137,
  removed: 35,
  agents: [
    {
      id: 'e1',
      name: 'Explore',
      job: 'Find every caller of redirectAfterLogin',
      state: 'done',
      last: 'Found 4 callers. 2 skip the safe-URL check.'
    },
    {
      id: 't1',
      name: 'general-purpose',
      job: 'Write tests for the safe-URL check',
      state: 'working'
    },
    { id: 'r1', name: 'code-reviewer', job: 'Review the fix', state: 'idle' }
  ],
  now: 'Running vitest in src/auth',
  working: true,
  partial: false,
  at: Date.now()
}

const summary: SessionRecapSummary = {
  headline: 'Found and fixed the login redirect loop. Now adding tests.',
  goal: 'Stop users being sent in a loop after they sign in.',
  done: [
    'Found the cause: the session guard checked the cookie before the callback set it',
    'Moved the cookie check after the callback in session-guard.ts',
    'Only same-site paths are allowed in ?next= (redirect.ts)',
    'Removed the unused isSafeUrl helper (url.ts)'
  ],
  problems: ['The first fix broke sign-out; solved by clearing the cookie on the callback too'],
  now: 'A subagent is writing tests; 12 of 18 pass.',
  needsYou: null,
  model: 'haiku',
  at: Date.now() - 2 * 60_000,
  cursor: 'm9'
}

const footer: SessionRecapFooterProps = {
  summary,
  model: 'haiku',
  setModel: () => {},
  writing: false,
  error: null,
  refresh: () => {},
  markdown: () => ''
}

const strip = (props: Partial<Parameters<typeof SessionRecapStripView>[0]>) => (
  <SessionRecapStripView
    facts={facts}
    summary={summary}
    waitingOnUser={false}
    open
    onToggle={() => {}}
    footer={footer}
    {...props}
  />
)

export const closed = defineFixture({ width: 760, render: () => strip({ open: false }) })

export const openWorking = defineFixture({ width: 760, render: () => strip({}) })

export const needsYou = defineFixture({
  width: 760,
  render: () =>
    strip({
      waitingOnUser: true,
      facts: { ...facts, working: false, now: null },
      summary: { ...summary, needsYou: 'Should ?next= allow subdomains like app.example.com?' }
    })
})

export const noSummaryYet = defineFixture({
  width: 760,
  render: () => strip({ summary: null, footer: { ...footer, summary: null, writing: true } })
})

export const narrow = defineFixture({ width: 420, render: () => strip({}) })

// A long session: 50 files, many outside the chat's folder, and 9 subagents.
const busyFacts: SessionRecapFacts = {
  ...facts,
  files: Array.from({ length: 50 }, (_, i) => ({
    path:
      i % 2
        ? `/Users/someone/Developer/forca-cli-gaps/src/cli/fleet/fleet-command-${i}.ts`
        : `src/main/fleet/dev-keep-terminals-${i}.ts`,
    added: 10 + i,
    removed: i % 3,
    deleted: false,
    agents: [i % 3 ? 'main' : 't1']
  })),
  agents: Array.from({ length: 9 }, (_, i) => ({
    id: i === 4 ? 't1' : `a${i}`,
    name: i % 2 ? 'Explore' : 'general-purpose',
    job: `Research step ${i + 1}: find how the PTY daemon keeps terminals across restarts`,
    state: i === 4 ? ('working' as const) : ('done' as const),
    last: 'I traced this through the source and did not run the app.'
  }))
}

export const openBusy = defineFixture({
  width: 1200,
  render: () => (
    <div className="flex h-[700px] flex-col">
      {strip({
        facts: busyFacts,
        summary: {
          ...summary,
          done: [...summary.done, ...summary.done.map((item) => `${item} (again)`)]
        },
        onShowAll: () => {}
      })}
      <div className="flex-1 p-4 text-[12px] text-muted-foreground">Chat messages go here.</div>
    </div>
  )
})

export const peek = defineFixture({
  width: 340,
  render: () => (
    <div className="w-80 rounded-md border border-border p-3">
      <SessionRecapPeekCard
        title="Fix login redirect loop"
        state="working"
        tool="Bash"
        record={{ sessionId: 's1', facts, summary }}
      />
    </div>
  )
})

export const peekNoRecap = defineFixture({
  width: 340,
  render: () => (
    <div className="w-80 rounded-md border border-border p-3">
      <SessionRecapPeekCard title="Upgrade Electron" state="stopped" tool={null} record={null} />
    </div>
  )
})

const call = (id: string, name: string, input: unknown, at: number, agentId?: string) => ({
  id,
  role: 'assistant' as const,
  source: 'transcript' as const,
  timestamp: at,
  ...(agentId ? { agentId } : {}),
  blocks: [{ type: 'tool-call' as const, name, input }]
})
const start = Date.parse('2026-12-14T10:02:00Z')
const messages: NativeChatMessage[] = [
  {
    id: 'u1',
    role: 'user',
    source: 'transcript',
    timestamp: start,
    blocks: [{ type: 'text', text: 'The login page loops back to /login. Fix it and add tests.' }]
  },
  call('a1', 'Read', { file_path: 'src/auth/session-guard.ts' }, start + 60_000),
  call('a2', 'Edit', { file_path: 'src/auth/session-guard.ts' }, start + 6 * 60_000),
  {
    id: 'a3',
    role: 'assistant',
    source: 'transcript',
    timestamp: start + 8 * 60_000,
    blocks: [
      {
        type: 'subagent-group',
        groupId: 'g',
        agents: [{ id: 't1', label: 'Write tests for the safe-URL check', state: 'working' }]
      }
    ]
  },
  call('s1', 'Bash', { command: 'pnpm vitest run src/auth' }, start + 12 * 60_000, 't1'),
  {
    id: 'a4',
    role: 'assistant',
    source: 'transcript',
    timestamp: start + 14 * 60_000,
    blocks: [{ type: 'text', text: 'Fixed the guard. Tests are running: 12 of 18 pass.' }]
  }
]

const treeFacts: SessionRecapFacts = {
  ...facts,
  agents: [
    ...facts.agents,
    { id: 'n1', name: 'Explore', job: 'Read the vitest config', state: 'done', parent: 't1' }
  ]
}

const panel = (tab: SessionRecapPanelTab) => (
  <div className="relative h-[640px]">
    <SessionRecapPanel
      container={null}
      onOpenChange={() => {}}
      initialTab={tab}
      title="Fix login redirect loop"
      facts={treeFacts}
      summary={summary}
      messages={messages}
      footer={footer}
    />
  </div>
)

export const panelAgents = defineFixture({ width: 900, render: () => panel('agents') })
export const panelFiles = defineFixture({ width: 900, render: () => panel('files') })
export const panelTimeline = defineFixture({ width: 900, render: () => panel('timeline') })

export const away = defineFixture({
  width: 760,
  render: () => (
    <SessionRecapChatRow
      text={sessionRecapChatText({
        headline: 'The redirect fix is in; tests are half written.',
        goal: 'Stop users being sent in a loop after they sign in.',
        done: ['Only same-site paths are allowed in ?next=', 'Removed the unused isSafeUrl helper'],
        problems: ['6 of 18 new tests fail on an expired-cookie case; still open'],
        files: 3,
        added: 131,
        removed: 21,
        agents: 1,
        prompts: 2,
        since: Date.now() - 14 * 60_000
      })}
    />
  )
})
