import { describe, expect, it } from 'vitest'
import { agentActionLabel } from './agent-drive-labels'

describe('agentActionLabel', () => {
  it('names actions on the page in plain words', () => {
    expect(agentActionLabel('browser.click')).toBe('clicking')
    expect(agentActionLabel('browser.fill')).toBe('typing')
  })

  it('names nothing for commands with no clear verb, so the tab keeps its title', () => {
    expect(agentActionLabel('browser.tabCreate')).toBeNull()
    expect(agentActionLabel('browser.tabList')).toBeNull()
    expect(agentActionLabel(undefined)).toBeNull()
  })
})
