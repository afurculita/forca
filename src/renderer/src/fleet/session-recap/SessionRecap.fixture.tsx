import { defineFixture } from '../../component-fixtures/component-fixture'
import type {
  SessionRecapFacts,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { SessionRecapStripView } from './SessionRecapStrip'
import { SessionRecapPeekCard } from './ForcaSessionRecapPeek'
import type { SessionRecapFooterProps } from './SessionRecapFooter'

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
  done: [
    'Found the cause: the session guard checked the cookie before the callback set it',
    'Moved the cookie check after the callback in session-guard.ts',
    'Only same-site paths are allowed in ?next= (redirect.ts)',
    'Removed the unused isSafeUrl helper (url.ts)'
  ],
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
