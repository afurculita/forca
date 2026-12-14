import { describe, expect, it } from 'vitest'
import { BOT_CREATED_KICKOFF, isBotCreatedKickoff } from '../../bot-created-kickoff'
import { botFirstKickoff } from '../../bots/bot-import'
import {
  FIRST_BOT_TEMPLATE_ID,
  firstBotKickoff,
  firstBotTemplateId,
  isFirstBotTemplateId
} from './first-bot-kickoff'

describe('firstBotTemplateId', () => {
  it('carries a language Forca has', () => {
    expect(firstBotTemplateId('de')).toBe('forca-first-bot@de')
    expect(firstBotTemplateId('zh-Hant')).toBe('forca-first-bot@zh-Hant')
  })

  it('leaves out a language Forca does not have', () => {
    expect(firstBotTemplateId('xx')).toBe(FIRST_BOT_TEMPLATE_ID)
    expect(firstBotTemplateId(undefined)).toBe(FIRST_BOT_TEMPLATE_ID)
  })

  it('is recognised with or without a language, and nothing else is', () => {
    expect(isFirstBotTemplateId('forca-first-bot')).toBe(true)
    expect(isFirstBotTemplateId('forca-first-bot@fr')).toBe(true)
    expect(isFirstBotTemplateId('forca-first-botty')).toBe(false)
    expect(isFirstBotTemplateId('code-reviewer')).toBe(false)
    expect(isFirstBotTemplateId(undefined)).toBe(false)
  })
})

describe('firstBotKickoff', () => {
  it('is null for any other bot', () => {
    expect(firstBotKickoff(undefined)).toBeNull()
    expect(firstBotKickoff('code-reviewer')).toBeNull()
  })

  it('stays a created kickoff, so status still shows it as setup', () => {
    expect(isBotCreatedKickoff(firstBotKickoff('forca-first-bot@de')!)).toBe(true)
  })

  it('asks for three first tasks, as options when the agent can ask', () => {
    const text = firstBotKickoff('forca-first-bot')!
    expect(text).toContain('three first tasks')
    expect(text).toContain('answer options')
    expect(text).toContain('1, 2 and 3')
  })

  it('names the language of the owner’s Forca', () => {
    expect(firstBotKickoff('forca-first-bot@de')).toContain('Write all of it in German')
    expect(firstBotKickoff('forca-first-bot')).toContain("the language your owner's messages use")
  })
})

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
