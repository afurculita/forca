import { describe, expect, it } from 'vitest'
import { newFocusSession } from '../../../../shared/fleet/focus/focus-session'
import { focusEndedNotice } from './use-focus-end-notice'

const session = newFocusSession({
  id: 's1',
  mood: 'write',
  task: 'Write the focus plan',
  minutes: 25,
  quietAgents: true,
  now: 0
})

describe('focusEndedNotice', () => {
  it('names the task, the break and the held updates', () => {
    expect(focusEndedNotice(session, 2)).toEqual({
      key: 's1:break',
      title: 'Focus time is up: Write the focus plan',
      body: '25 minutes of Write done. Take a 5 minute break. Agent updates waiting: 2'
    })
  })

  it('leaves out what is not there', () => {
    expect(focusEndedNotice({ ...session, task: '' }, 0)).toEqual({
      key: 's1:break',
      title: 'Focus time is up',
      body: '25 minutes of Write done. Take a 5 minute break.'
    })
  })
})
