import { defineFixture } from '../../component-fixtures/component-fixture'
import type { StructuredAgentSubagentRoster } from '../../../../shared/agent-session/view/structured-agent-session-subagent-roster'
import type { NativeChatSubagentEntry } from '../../../../shared/native-chat/native-chat-types'
import { Button } from '@/components/ui/button'
import { ForcaSubagentCards } from './ForcaSubagentCards'
import { seedSubagentSummary } from './use-subagent-summary'

const now = Date.now()
const entries: NativeChatSubagentEntry[] = [
  {
    id: 'topup',
    label: 'BB credits payment switch + balance card',
    state: 'working',
    startedAt: now - 17 * 60_000,
    agentType: 'general-purpose',
    model: 'claude-opus-5-5',
    tokens: 48_200,
    operation: { toolName: 'Bash', input: 'pnpm vitest run src/billing/balance-card.test.tsx' },
    lastMessage:
      'The payment switch now reads the BB credit balance first. I added a BalanceCard under the plan picker.\n\nNext I am running the billing tests to check the top-up flow still charges Stripe only when credits run out.'
  },
  {
    id: 'history',
    label: 'Submission History API filter test',
    state: 'completed',
    startedAt: now - 9 * 60_000,
    settledAt: now - 2 * 60_000,
    agentType: 'general-purpose',
    model: 'claude-sonnet-5-5',
    tokens: 21_900,
    lastMessage:
      'Added a filter-by-status test to submission-history.spec.ts. The full spec passes: 52 of 52 tests. No source changes were needed.'
  },
  {
    id: 'explore',
    label: 'Find every caller of chargeCustomer',
    state: 'working',
    startedAt: now - 40_000,
    agentType: 'Explore',
    model: 'claude-haiku-5-5',
    operation: { toolName: 'Grep', input: 'chargeCustomer' }
  }
]
seedSubagentSummary(
  entries[0],
  'Wired the payment switch to use BB credits first and added the balance card. Now running billing tests.'
)
seedSubagentSummary(
  entries[1],
  'Added the status filter test. All 52 tests pass, nothing else changed.'
)

const roster: StructuredAgentSubagentRoster = new Map(
  entries.map((entry, index) => [
    entry.id,
    {
      entry,
      rosterItemId: entry.id,
      rosterPosition: { sequence: index, index: 0 },
      rosterRevision: 1
    }
  ])
)

function cards(openIds?: ReadonlySet<string>) {
  return (
    <div className="[--chat-content-max-width:44rem]">
      <ForcaSubagentCards
        target={{ kind: 'local' }}
        paneKey="fixture"
        roster={roster}
        isVisible
        openIds={openIds}
        // The chat passes its own Stop; this one looks the same.
        stopSlot={() => (
          <Button type="button" variant="outline" size="xs">
            Stop
          </Button>
        )}
      />
    </div>
  )
}

export const collapsed = defineFixture({ width: 820, render: () => cards() })
export const expanded = defineFixture({ width: 820, render: () => cards(new Set(['topup'])) })
