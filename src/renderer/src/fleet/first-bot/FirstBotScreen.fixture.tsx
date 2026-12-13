import type { JSX } from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { FirstBotScreen } from './FirstBotScreen'

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600))

// The screen is fixed to the window; a transformed box holds it so the frame has its size.
function framed(): JSX.Element {
  return (
    <div style={{ position: 'relative', height: 780, transform: 'translateZ(0)' }}>
      <FirstBotScreen />
    </div>
  )
}

export const withAgents = defineFixture({
  width: 1100,
  store: {
    localDetectedAgentIdsByContext: { host: ['claude', 'codex'] },
    ensureDetectedAgents: async () => ['claude', 'codex']
  },
  render: framed,
  interact: settle
})

export const pickedStarter = defineFixture({
  width: 1100,
  store: {
    localDetectedAgentIdsByContext: { host: ['claude', 'codex'] },
    ensureDetectedAgents: async () => ['claude', 'codex']
  },
  render: framed,
  interact: async (frame) => {
    await settle()
    const card = [...frame.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')].find(
      (button) => button.textContent?.includes('Trip Planner')
    )
    card?.click()
    await settle()
  }
})
