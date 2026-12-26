import { describe, expect, it } from 'vitest'
import type { BotAgentMenuModel } from '../../../../shared/bots/settings/bot-agent-choices'
import { firstBotAgentRows, pickFreeOpenCodeModel } from './first-bot-brains'
import {
  EMPTY_FIRST_BOT_DRAFT,
  FIRST_BOT_STARTERS,
  matchingStarterId,
  starterDraft
} from './first-bot-starters'
import { FREE_KEY, firstBotCreateParams } from './first-bot-create'

const settled = (
  rows: Extract<BotAgentMenuModel, { state: 'settled' }>['rows']
): BotAgentMenuModel => ({
  state: 'settled',
  rows,
  detection: { detectedIds: [] }
})

describe('firstBotAgentRows', () => {
  it('lists nothing while the menu loads', () => {
    expect(firstBotAgentRows({ state: 'loading' }, 'claude')).toEqual([])
  })

  it('puts ready agents first, the default leading, then those that install first', () => {
    const rows = firstBotAgentRows(
      settled([
        { kind: 'chat', agent: 'opencode', setup: true },
        { kind: 'chat', agent: 'claude', setup: true },
        { kind: 'chat', agent: 'grok' },
        { kind: 'chat', agent: 'codex' }
      ]),
      'grok'
    )
    expect(rows).toEqual([
      { agent: 'grok', ready: true },
      { agent: 'codex', ready: true },
      { agent: 'claude', ready: false },
      { agent: 'opencode', ready: false }
    ])
  })

  it('skips rows that cannot chat and agents bots don’t run, and merges repeats', () => {
    const rows = firstBotAgentRows(
      settled([
        { kind: 'chat-unavailable', agent: 'claude', reason: 'not-on-host' },
        { kind: 'terminal', agent: 'codex' },
        { kind: 'chat', agent: 'codex', setup: true },
        { kind: 'cli', agent: 'codex', chat: true },
        { kind: 'chat', agent: 'aider' }
      ]),
      null
    )
    expect(rows).toEqual([{ agent: 'codex', ready: true }])
  })
})

describe('pickFreeOpenCodeModel', () => {
  it('prefers OpenCode’s own free models, in listing order', () => {
    expect(
      pickFreeOpenCodeModel([
        { id: 'anthropic/claude-sonnet' },
        { id: 'openrouter/some-model-free' },
        { id: 'opencode/deepseek-v4.1-flash-free' },
        { id: 'opencode/big-pickle' }
      ])
    ).toBe('opencode/deepseek-v4.1-flash-free')
  })

  it('takes big-pickle, and a free id with a variant after it', () => {
    expect(pickFreeOpenCodeModel([{ id: 'opencode/big-pickle' }])).toBe('opencode/big-pickle')
    expect(pickFreeOpenCodeModel([{ id: 'opencode/mimo-flash-free/default' }])).toBe(
      'opencode/mimo-flash-free/default'
    )
  })

  it('finds none when nothing is free', () => {
    expect(
      pickFreeOpenCodeModel([{ id: 'opencode/gpt-5' }, { id: 'opencode/freedom-1' }])
    ).toBeNull()
    expect(pickFreeOpenCodeModel([])).toBeNull()
  })
})

describe('starters', () => {
  it('offers everyday and work ideas with distinct ids', () => {
    const ids = FIRST_BOT_STARTERS.map((starter) => starter.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(FIRST_BOT_STARTERS.some((starter) => starter.group === 'everyday')).toBe(true)
    expect(FIRST_BOT_STARTERS.some((starter) => starter.group === 'work')).toBe(true)
  })

  it('fills the fields from a card, and stays picked only while they still match', () => {
    const draft = starterDraft(FIRST_BOT_STARTERS[0])
    expect(draft.name).toBe(FIRST_BOT_STARTERS[0].name)
    expect(matchingStarterId(draft)).toBe(FIRST_BOT_STARTERS[0].id)
    expect(matchingStarterId({ ...draft, name: 'My helper' })).toBeNull()
    expect(matchingStarterId(EMPTY_FIRST_BOT_DRAFT)).toBeNull()
  })
})

describe('firstBotCreateParams', () => {
  it('pins the free model on OpenCode for the free row', () => {
    const params = firstBotCreateParams(
      FREE_KEY,
      { model: 'opencode/big-pickle' },
      starterDraft(FIRST_BOT_STARTERS[1])
    )
    expect(params).toMatchObject({
      name: 'Trip Planner',
      agent: 'opencode',
      launch: { model: 'opencode/big-pickle' },
      seed: { purpose: FIRST_BOT_STARTERS[1].purpose },
      avatar: `mascot:${FIRST_BOT_STARTERS[1].mascot}`,
      avatarColor: FIRST_BOT_STARTERS[1].color
    })
  })

  it('sends only a name and agent for an untouched draft on a ready agent', () => {
    expect(firstBotCreateParams('claude', undefined, EMPTY_FIRST_BOT_DRAFT)).toEqual({
      name: EMPTY_FIRST_BOT_DRAFT.name,
      agent: 'claude',
      fromTemplate: { id: expect.stringMatching(/^forca-first-bot/), skills: [] }
    })
  })
})
