// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

const rpc = vi.hoisted(() => ({ call: vi.fn() }))
vi.mock('@/runtime/rpc/calls/runtime-rpc-call', () => ({ callRuntimeRpc: rpc.call }))

import { ForcaCommandCards } from './ForcaCommandCards'
import { commandBackground, commandChild } from './command-cards-fixture-data'

afterEach(() => {
  cleanup()
  rpc.call.mockReset()
})

it('shows a running command full width with its live last output line and Stop', async () => {
  rpc.call.mockResolvedValue({ text: 'compiling 1/3\ncompiling 3/3', size: 30, cut: false })
  const stop = vi.fn((taskId: string) => <button type="button">Stop {taskId}</button>)
  render(
    <ForcaCommandCards
      sessionId="s1"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([
        commandChild({ id: 'c1', providerId: 'bt1', description: 'Build Forca Mac app' })
      ])}
      isVisible
      stopSlot={stop}
    />
  )
  expect(screen.getByText('Build Forca Mac app')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Stop bt1' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByText('compiling 3/3')).toBeInTheDocument())
  expect(rpc.call).toHaveBeenCalledWith(
    { kind: 'local' },
    'fleetCommandOutput.tail',
    { taskId: 'bt1', bytes: 2048 },
    { timeoutMs: 10_000 }
  )
  fireEvent.click(screen.getByRole('button', { expanded: false }))
  await waitFor(() => expect(screen.getByText('Live output')).toBeInTheDocument())
})

it('says when the agent shares no output file', async () => {
  rpc.call.mockResolvedValue(null)
  render(
    <ForcaCommandCards
      sessionId="s1"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([
        commandChild({ id: 'c1', providerId: 'bt2', description: 'Watch logs' })
      ])}
      isVisible
      openIds={new Set(['c1'])}
    />
  )
  await waitFor(() =>
    expect(
      screen.getByText('This agent does not share live output for background commands.')
    ).toBeInTheDocument()
  )
})

it('draws nothing while the chat is hidden', () => {
  const { container } = render(
    <ForcaCommandCards
      sessionId="s1"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([commandChild({ id: 'c1', providerId: 'bt3' })])}
      isVisible={false}
    />
  )
  expect(container).toBeEmptyDOMElement()
  expect(rpc.call).not.toHaveBeenCalled()
})

it("does not carry one chat's ended cards into another chat in the same pane", () => {
  rpc.call.mockResolvedValue(null)
  const { rerender } = render(
    <ForcaCommandCards
      sessionId="old-chat"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([
        commandChild({ id: 'c1', providerId: 'bt4', description: 'Run the sync script' })
      ])}
      isVisible
    />
  )
  expect(screen.getByText('Run the sync script')).toBeInTheDocument()
  // The same chat dropping the command keeps it as an ended card for a while.
  rerender(
    <ForcaCommandCards
      sessionId="old-chat"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([])}
      isVisible
    />
  )
  expect(screen.getByText('Run the sync script')).toBeInTheDocument()
  // A new chat in the same pane starts with no cards.
  rerender(
    <ForcaCommandCards
      sessionId="new-chat"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([])}
      isVisible
    />
  )
  expect(screen.queryByText('Run the sync script')).not.toBeInTheDocument()
})

it('folds ended cards past two into a row that shows or clears them', () => {
  rpc.call.mockResolvedValue(null)
  const ended = [1, 2, 3, 4].map((n) =>
    commandChild({
      id: `e${n}`,
      providerId: `be${n}`,
      description: `Ended job ${n}`,
      membership: 'settled',
      outcome: 'succeeded',
      firstObservedAt: Date.now() - n * 1000,
      settledAt: Date.now()
    })
  )
  render(
    <ForcaCommandCards
      sessionId="s1"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground(ended)}
      isVisible
    />
  )
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Show 2 more ended commands' }))
  expect(screen.getAllByRole('listitem')).toHaveLength(4)
  fireEvent.click(screen.getByRole('button', { name: 'Clear ended' }))
  expect(screen.queryAllByRole('listitem')).toHaveLength(0)
})

it('says an ended command with exit code 0 is done, in plain words', async () => {
  rpc.call.mockResolvedValue({ text: '[exited with code 0]', size: 20, cut: false })
  const { rerender } = render(
    <ForcaCommandCards
      sessionId="s1"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([
        commandChild({ id: 'c1', providerId: 'bt9', description: 'Ask Astra to critique' })
      ])}
      isVisible
    />
  )
  // The host stops listing it: the card keeps it, and the exit code says how it went.
  rerender(
    <ForcaCommandCards
      sessionId="s1"
      target={{ kind: 'local' }}
      backgroundTasks={commandBackground([])}
      isVisible
    />
  )
  await waitFor(() =>
    expect(screen.getByText('Finished without errors (exit code 0).')).toBeInTheDocument()
  )
  expect(screen.getByText(/^Done/)).toBeInTheDocument()
  expect(screen.queryByText('[exited with code 0]')).not.toBeInTheDocument()
})
