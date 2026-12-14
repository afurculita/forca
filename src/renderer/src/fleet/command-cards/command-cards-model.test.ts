import { describe, expect, it } from 'vitest'
import {
  COMMAND_CARD_RECENT_MS,
  commandCardElapsed,
  commandCardsCoverDock,
  commandCardsFrom,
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

  it('counts time while running and stops at the end', () => {
    const [entry] = commandCardsFrom(
      commandBackground([commandChild({ id: 'c1', providerId: 'b1', firstObservedAt: 1000 })])
    )
    expect(commandCardElapsed(entry!, 66_000)).toBe('1m 5s')
    expect(commandCardElapsed({ ...entry!, state: 'done', settledAt: 31_000 }, 99_000)).toBe('30s')
  })

  it('lets the chip hide only when the cards show everything it lists', () => {
    const commands = commandBackground([commandChild({ id: 'c1', providerId: 'b1' })])
    expect(commandCardsCoverDock(commands, false, true)).toBe(true)
    expect(commandCardsCoverDock(commands, false, false)).toBe(false)
    const mixed = commandBackground([
      commandChild({ id: 'c1', providerId: 'b1' }),
      { ...commandChild({ id: 'm1', providerId: 'm1' }), kind: 'monitor' }
    ])
    expect(commandCardsCoverDock(mixed, false, true)).toBe(false)
    expect(
      commandCardsCoverDock({ ...commands, workerDock: { revision: '1', open: true } }, false, true)
    ).toBe(false)
  })
})
