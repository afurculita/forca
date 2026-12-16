import { describe, expect, it } from 'vitest'
import { fleetTaskEventsFrom, shellWords } from './fleet-task-tool-events'

const printed = [
  'LOCAL-7 Icon phase B: Colors',
  'Task: forca-task:///local/p1/7',
  'Status: In progress',
  'Assignee: unassigned'
].join('\n')

describe('shellWords', () => {
  it('drops quotes, keeps operators', () => {
    expect(shellWords(`a "b c" 'd' e\\ f && g; h`)).toEqual([
      'a',
      'b c',
      'd',
      'e f',
      '&&',
      'g',
      ';',
      'h'
    ])
  })
})

describe('fleetTaskEventsFrom', () => {
  it('reads a started phase from the command and its printed task', () => {
    expect(
      fleetTaskEventsFrom('orca fleet-tasks update LOCAL-7 --status "In progress"', printed)
    ).toEqual([
      {
        kind: 'started',
        key: 'LOCAL-7',
        title: 'Icon phase B: Colors',
        ref: { adapter: 'local', sourceId: 'p1', id: '7' },
        note: null
      }
    ])
  })

  it('reads finish with its handoff note, and a decision asked with --json output', () => {
    const [finished] = fleetTaskEventsFrom(
      `orca fleet-tasks finish LOCAL-7 --handoff 'Colors are in.'`,
      printed.replace('In progress', 'Done')
    )
    expect(finished.kind).toBe('finished')
    expect(finished.note).toBe('Colors are in.')
    const json = JSON.stringify({
      ok: true,
      result: {
        key: 'LOCAL-9',
        title: 'Decide: round?',
        ref: { adapter: 'local', sourceId: 'p1', id: '9' }
      }
    })
    const [asked] = fleetTaskEventsFrom(
      'orca fleet-tasks create --tracker local --source p1 --labels decision --title "Decide: round?" --json',
      json
    )
    expect(asked).toMatchObject({ kind: 'asked', key: 'LOCAL-9', title: 'Decide: round?' })
  })

  it('reads several calls in one script without guessing from the output', () => {
    const events = fleetTaskEventsFrom(
      'orca fleet-tasks comment add LOCAL-3 --body "Looked." && orca fleet-tasks create --labels follow-up --title "Fix it"',
      'Added comment c1'
    )
    expect(events.map((e) => [e.kind, e.key, e.title, e.note])).toEqual([
      ['commented', 'LOCAL-3', null, 'Looked.'],
      ['follow-up', null, 'Fix it', null]
    ])
  })

  it('ignores commands that change nothing and other tools', () => {
    expect(fleetTaskEventsFrom('orca fleet-tasks show LOCAL-3', printed)).toEqual([])
    expect(fleetTaskEventsFrom('git status', '')).toEqual([])
  })
})
