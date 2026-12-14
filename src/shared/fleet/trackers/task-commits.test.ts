import { describe, expect, it } from 'vitest'
import { taskKeysIn } from './task-commits'

describe('task keys in commit messages', () => {
  it('reads every key on Task lines, in any case, and nothing else', () => {
    const message = [
      'feat: thing',
      '',
      'Fixes LOCAL-9 in passing.',
      'Task: LOCAL-3, local-4',
      'task: LOCAL-12 (done)',
      'Not a Task: LOCAL-99',
      '',
      'Co-Authored-By: someone'
    ].join('\n')
    expect(taskKeysIn(message)).toEqual(['LOCAL-3', 'LOCAL-4', 'LOCAL-12'])
  })

  it('does not take a longer key for a shorter one', () => {
    expect(taskKeysIn('Task: LOCAL-220')).toEqual(['LOCAL-220'])
    expect(taskKeysIn('Task: LOCAL-220').includes('LOCAL-22')).toBe(false)
  })
})
