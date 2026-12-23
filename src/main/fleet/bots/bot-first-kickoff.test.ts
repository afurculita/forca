import { describe, expect, it } from 'vitest'
import { BOT_CREATED_KICKOFF } from '../../../shared/bot-created-kickoff'
import { firstBotKickoff } from '../../../shared/fleet/first-bot/first-bot-kickoff'
import { forcaBotFirstKickoff as botFirstKickoff } from './bot-first-kickoff'

describe('botFirstKickoff', () => {
  it('welcomes a first-bot screen bot with the first tasks', () => {
    expect(botFirstKickoff({ name: 'Sidekick', templateId: 'forca-first-bot@fr' })).toBe(
      firstBotKickoff('forca-first-bot@fr')
    )
  })

  it('leaves every other bot’s first turn as it was', () => {
    expect(botFirstKickoff({ name: 'Plain' })).toBe(BOT_CREATED_KICKOFF)
    expect(botFirstKickoff({ name: 'Unknown', templateId: 'not-a-template' })).toBe(
      BOT_CREATED_KICKOFF
    )
  })
})
