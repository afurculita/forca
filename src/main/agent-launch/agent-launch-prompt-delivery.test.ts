import { describe, expect, it } from 'vitest'
import { launchPromptCreateInputs } from './agent-launch-prompt-delivery'

const intent = { prompt: { text: 'Fix the login bug', delivery: 'submit' as const } }

describe('launchPromptCreateInputs', () => {
  it('stamps who typed the opening message', () => {
    const inputs = launchPromptCreateInputs(intent, undefined, { by: 'agent' })
    expect(inputs.firstMessage?.body).toMatchObject({ typedBy: { by: 'agent' } })
  })

  it('leaves a host-made opener unstamped', () => {
    const inputs = launchPromptCreateInputs(intent)
    expect(inputs.firstMessage?.body).not.toHaveProperty('typedBy')
  })
})
