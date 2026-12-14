// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { NativeChatSubagentEntry } from '../../../../shared/native-chat/native-chat-types'

const rpc = vi.hoisted(() => ({ call: vi.fn(), open: vi.fn() }))
vi.mock('@/runtime/rpc/calls/runtime-rpc-call', () => ({ callRuntimeRpc: rpc.call }))
vi.mock('@/components/native-chat/subagents/native-chat-open-subagent', () => ({
  openNativeChatSubagent: rpc.open
}))

import { ForcaSubagentCards } from './ForcaSubagentCards'
import { seedSubagentSummary } from './use-subagent-summary'

afterEach(cleanup)

function roster(entries: NativeChatSubagentEntry[]) {
  return new Map(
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
}

it('shows the Haiku line collapsed and everything once opened', () => {
  const entry: NativeChatSubagentEntry = {
    id: 'topup',
    label: 'BB credits payment switch',
    state: 'working',
    startedAt: Date.now() - 17 * 60_000,
    model: 'claude-opus-5-5',
    operation: { toolName: 'Bash', input: 'pnpm test' },
    lastMessage: 'Long latest message from the subagent.'
  }
  seedSubagentSummary(entry, 'Switched payments to credits. Running tests now.')
  render(
    <ForcaSubagentCards
      target={{ kind: 'local' }}
      paneKey="p"
      roster={roster([entry])}
      isVisible
      stopSlot={(agentId) => <button type="button">{`Stop ${agentId}`}</button>}
    />
  )
  expect(screen.getByText('BB credits payment switch')).toBeInTheDocument()
  expect(screen.getByText('Stop topup')).toBeInTheDocument()
  expect(screen.getByText('Running · 17m')).toBeInTheDocument()
  expect(screen.getByText('Switched payments to credits. Running tests now.')).toBeInTheDocument()
  expect(screen.queryByText('Long latest message from the subagent.')).toBeNull()
  expect(rpc.call).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { expanded: false }))
  expect(screen.getByText('Long latest message from the subagent.')).toBeInTheDocument()
  expect(screen.getByText('Bash: pnpm test')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Open full transcript'))
  expect(rpc.open).toHaveBeenCalledWith('p', 'topup')
})

it('asks Haiku at once for a finished subagent with no summary yet', async () => {
  rpc.call.mockResolvedValueOnce({ text: 'All 52 tests pass.' })
  const entry: NativeChatSubagentEntry = {
    id: 'done',
    label: 'Filter test',
    state: 'completed',
    startedAt: Date.now() - 60_000,
    settledAt: Date.now() - 1000,
    lastMessage: 'Added the test. 52 of 52 pass.'
  }
  render(
    <ForcaSubagentCards target={{ kind: 'local' }} paneKey="p" roster={roster([entry])} isVisible />
  )
  expect(await screen.findByText('All 52 tests pass.')).toBeInTheDocument()
  expect(rpc.call).toHaveBeenCalledWith(
    { kind: 'local' },
    'fleetSubagentSummary.summarize',
    expect.objectContaining({ agentId: 'done', state: 'completed' }),
    { timeoutMs: 90_000 }
  )
  fireEvent.click(screen.getByLabelText('Hide this card'))
  expect(screen.queryByText('Filter test')).toBeNull()
})
