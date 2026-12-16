import { describe, expect, it } from 'vitest'
import {
  COMMAND_CARD_RECENT_MS,
  commandCardElapsed,
  commandCardSummary,
  commandCardsCoverDock,
  commandCardsFrom,
  foldEndedCommandCards,
  mergeCommandCards
} from './command-cards-model'
import { commandBackground, commandChild } from './command-cards-fixture-data'

describe('command cards model', () => {
  it('lists only commands, named by their description', () => {
    const view = commandBackground([
      commandChild({ id: 'c1', providerId: 'b1', description: 'Build the app' }),
      { ...commandChild({ id: 'a1', providerId: 'x1' }), kind: 'agent' }
    ])
    const cards = commandCardsFrom(view)
    expect(cards).toHaveLength(1)
    expect(cards[0]).toMatchObject({
      id: 'c1',
      taskId: 'b1',
      label: 'Build the app',
      state: 'running'
    })
  })

  it('reads how a settled command ended', () => {
    const view = commandBackground([
      commandChild({
        id: 'c1',
        providerId: 'b1',
        membership: 'settled',
        outcome: 'failed',
        settledAt: 5
      })
    ])
    expect(commandCardsFrom(view)[0]?.state).toBe('failed')
  })

  it('keeps a command the host stopped listing as ended, then drops it after a while', () => {
    const now = 1_000_000
    const [running] = commandCardsFrom(
      commandBackground([commandChild({ id: 'c1', providerId: 'b1', firstObservedAt: now - 5000 })])
    )
    const kept = mergeCommandCards([running!], [], new Set(), now)
    expect(kept[0]).toMatchObject({ id: 'c1', state: 'ended', settledAt: now })
    expect(mergeCommandCards(kept, [], new Set(), now + COMMAND_CARD_RECENT_MS + 1)).toEqual([])
    expect(mergeCommandCards(kept, [], new Set(['c1']), now)).toEqual([])
  })

  it('folds ended cards past the first two, and never folds a live one', () => {
    const now = 1_000_000
    const entries = mergeCommandCards(
      [],
      commandCardsFrom(
        commandBackground([
          commandChild({ id: 'live', providerId: 'b0', firstObservedAt: now - 1 }),
          ...[1, 2, 3, 4].map((n) =>
            commandChild({
              id: `e${n}`,
              providerId: `b${n}`,
              membership: 'settled',
              outcome: 'succeeded',
              firstObservedAt: now - n * 1000,
              settledAt: now - 10
            })
          )
        ])
      ),
      new Set(),
      now
    )
    const folded = foldEndedCommandCards(entries, false)
    expect(folded.shown.map((entry) => entry.id)).toEqual(['live', 'e1', 'e2'])
    expect(folded).toMatchObject({ ended: 4, hidden: 2 })
    expect(foldEndedCommandCards(entries, true)).toMatchObject({ ended: 4, hidden: 0 })
    expect(foldEndedCommandCards(entries, true).shown).toHaveLength(5)
  })

  it('counts time while running and stops at the end', () => {
    const [entry] = commandCardsFrom(
      commandBackground([commandChild({ id: 'c1', providerId: 'b1', firstObservedAt: 1000 })])
    )
    expect(commandCardElapsed(entry!, 66_000)).toBe('1m 5s')
    expect(commandCardElapsed({ ...entry!, state: 'done', settledAt: 31_000 }, 99_000)).toBe('30s')
  })

  it('lets the chip hide only when every live item has a card', () => {
    const commands = commandBackground([commandChild({ id: 'c1', providerId: 'b1' })])
    expect(commandCardsCoverDock(commands, false, true)).toBe(true)
    expect(commandCardsCoverDock(commands, false, false)).toBe(false)
    expect(
      commandCardsCoverDock({ ...commands, workerDock: { revision: '1', open: true } }, false, true)
    ).toBe(false)
    expect(commandCardsCoverDock({ ...commands, incomplete: true }, false, true)).toBe(false)
    const withAgent = commandBackground([
      commandChild({ id: 'c1', providerId: 'b1' }),
      { ...commandChild({ id: 'a1', providerId: 'x1' }), kind: 'agent' }
    ])
    expect(commandCardsCoverDock(withAgent, true, true)).toBe(true)
    expect(commandCardsCoverDock(withAgent, false, true)).toBe(false)
  })

  it('gives monitors, workflows and unclassified tasks a card, so they hide the chip too', () => {
    const view = commandBackground([
      {
        ...commandChild({ id: 'm1', providerId: 'm1', description: 'Watch the logs' }),
        kind: 'monitor'
      },
      { ...commandChild({ id: 'w1', providerId: 'w1' }), kind: 'workflow' },
      { ...commandChild({ id: 'u1', providerId: 'u1' }), kind: 'unknown' }
    ])
    expect(commandCardsFrom(view).map((card) => card.id)).toEqual(['m1', 'w1', 'u1'])
    expect(commandCardsCoverDock(view, false, true)).toBe(true)
  })

  it('keeps the chip hidden for finished work whose card has gone', () => {
    const view = commandBackground([
      { ...commandChild({ id: 'a1', providerId: 'x1' }), kind: 'agent' },
      commandChild({ id: 'c1', providerId: 'b1', membership: 'settled', settledAt: 5 }),
      commandChild({ id: 'c2', providerId: 'b2', membership: 'settled', settledAt: 6 })
    ])
    // The subagent runs with its card; the two old commands have no cards left.
    expect(commandCardsCoverDock(view, true, false)).toBe(true)
    // With nothing running and no cards, the chip stays hidden too.
    const old = commandBackground([
      commandChild({ id: 'c1', providerId: 'b1', membership: 'settled', settledAt: 5 })
    ])
    expect(commandCardsCoverDock(old, false, false)).toBe(true)
  })
})

describe('command card summary', () => {
  const ended = {
    id: 'c1',
    taskId: 't1',
    label: 'Ask Astra to critique the page',
    state: 'ended' as const,
    startedAt: 0,
    settledAt: 83_000,
    message: null,
    detail: null
  }

  it('turns an unknown end with exit code 0 into done, and hides the marker', () => {
    expect(commandCardSummary(ended, 'Saved critique.md\n[exited with code 0]\n')).toEqual({
      state: 'done',
      exitCode: 0,
      line: 'Saved critique.md',
      message: null
    })
  })

  it('turns a non-zero exit code into failed', () => {
    expect(commandCardSummary(ended, '[exited with code 3]')).toMatchObject({
      state: 'failed',
      exitCode: 3,
      line: null
    })
  })

  it('reads the exit code from the provider message too', () => {
    expect(commandCardSummary({ ...ended, message: 'Exited with code 1.' }, null)).toMatchObject({
      state: 'failed',
      exitCode: 1,
      line: null,
      message: null
    })
  })

  it('leaves ordinary output and running commands alone', () => {
    expect(commandCardSummary(ended, 'all good')).toMatchObject({
      state: 'ended',
      exitCode: null,
      line: 'all good'
    })
    expect(
      commandCardSummary({ ...ended, state: 'running' }, '[exited with code 0]')
    ).toMatchObject({ state: 'running', exitCode: null })
  })
})
