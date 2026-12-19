// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FleetAgentDriveTabLabel } from './AgentDriveTab'
import type { AgentDrive } from './use-agent-drive'

function drive(state: AgentDrive['state'], action: string | null = null): AgentDrive {
  return {
    pageId: 'page-1',
    state,
    agent: 'claude',
    name: 'Claude',
    action,
    steps: [],
    worktreeId: null,
    chatTabId: null
  }
}

afterEach(cleanup)

describe('FleetAgentDriveTabLabel', () => {
  it('shows the page title, never the agent or its state, in every state (FOR-461)', () => {
    const states = [drive('working'), drive('working', 'clicking'), drive('done'), drive('needs')]
    for (const entry of [...states, drive('paused')]) {
      const { container, unmount } = render(
        <FleetAgentDriveTabLabel drive={entry} title="Sentry issue 881" className="" />
      )
      const label = container.querySelector('[data-fleet-agent-drive-label]')
      expect(label?.textContent).toBe('Sentry issue 881')
      unmount()
    }
  })

  it('still says who drives the page and what it is doing, for screen readers', () => {
    const { container } = render(
      <FleetAgentDriveTabLabel drive={drive('done')} title="Checkout" className="" />
    )
    const label = container.querySelector('[data-fleet-agent-drive-label]')
    expect(label?.getAttribute('aria-label')).toBe('Claude is using Checkout: done')
  })
})
