import { describe, expect, it } from 'vitest'
import { sendBackMessage } from './goal-approval'

describe('sendBackMessage', () => {
  it('quotes the note, names the plan file and says how to ask again', () => {
    const message = sendBackMessage(
      { id: 'g-1', name: 'Sync', description: 'Plan: fleet/plans/sync.md' },
      '  Split phase 2.  '
    )
    expect(message).toBe(
      [
        'The plan for the goal "Sync" was sent back. Change it:',
        'Split phase 2.',
        '',
        "Update fleet/plans/sync.md and the goal's tasks. Then run `orca fleet-tasks goals update g-1 --draft` to ask for approval again."
      ].join('\n')
    )
  })
})
