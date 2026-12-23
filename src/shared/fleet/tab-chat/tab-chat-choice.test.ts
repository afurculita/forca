import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TAB_CHAT_CHOICE,
  readTabChatChoice,
  tabChatGenerationParams
} from './tab-chat-choice'
import {
  tabChatChoiceDraft,
  tabChatChoiceFromPick,
  tabChatLaunchInputs
} from './tab-chat-choice-draft'
import type { AgentPickerEntry } from '../../agent-launch/picker/agent-launch-picker'

describe('readTabChatChoice', () => {
  it('starts on Claude Haiku with Fast and Ultracode off', () => {
    expect(readTabChatChoice(undefined)).toEqual(DEFAULT_TAB_CHAT_CHOICE)
    expect(DEFAULT_TAB_CHAT_CHOICE).toMatchObject({
      agent: 'claude',
      model: 'haiku',
      fast: false,
      ultracode: false
    })
    expect(DEFAULT_TAB_CHAT_CHOICE.effort).toBeUndefined()
  })

  it('moves the old model pref over to Claude', () => {
    expect(readTabChatChoice(undefined, 'sonnet')).toMatchObject({
      agent: 'claude',
      model: 'sonnet',
      modelLabel: 'Sonnet',
      fast: false,
      ultracode: false
    })
    expect(readTabChatChoice(undefined, 'gpt')).toEqual(DEFAULT_TAB_CHAT_CHOICE)
  })

  it('keeps a saved choice and drops what it cannot use', () => {
    expect(
      readTabChatChoice(
        { agent: 'codex', model: 'gpt-5.5', effort: 'high', fast: true, ultracode: 'yes' },
        'opus'
      )
    ).toEqual({ agent: 'codex', model: 'gpt-5.5', effort: 'high', fast: true, ultracode: false })
    expect(readTabChatChoice({ agent: 'nope', model: 'x' })).toEqual(DEFAULT_TAB_CHAT_CHOICE)
    expect(readTabChatChoice({ agent: 'claude', model: 'default', effort: 'ultracode' })).toEqual({
      agent: 'claude',
      fast: false,
      ultracode: false
    })
  })
})

describe('tabChatGenerationParams', () => {
  it('runs Claude on Haiku when an older window names nothing', () => {
    expect(tabChatGenerationParams({})).toEqual({ agentId: 'claude', model: 'haiku' })
    expect(tabChatGenerationParams({ model: 'opus' })).toEqual({ agentId: 'claude', model: 'opus' })
  })

  it('passes the effort as the thinking level when the model takes it', () => {
    expect(tabChatGenerationParams({ agent: 'claude', model: 'opus', effort: 'high' })).toEqual({
      agentId: 'claude',
      model: 'opus',
      thinkingLevel: 'high'
    })
    // A full model id the CLI lists is taken as is, with its level.
    expect(
      tabChatGenerationParams({ agent: 'claude', model: 'claude-opus-5-5', effort: 'max' })
    ).toEqual({ agentId: 'claude', model: 'claude-opus-5-5', thinkingLevel: 'max' })
  })

  it('leaves out a level the model would refuse, and Ultracode', () => {
    // Haiku takes Claude's levels (upstream #77535), but none named 'minimal'.
    expect(tabChatGenerationParams({ agent: 'claude', model: 'haiku', effort: 'minimal' })).toEqual(
      { agentId: 'claude', model: 'haiku' }
    )
    expect(
      tabChatGenerationParams({ agent: 'claude', model: 'opus', effort: 'ultracode' })
    ).toEqual({ agentId: 'claude', model: 'opus' })
  })

  it("uses another agent's default model when none is picked", () => {
    const params = tabChatGenerationParams({ agent: 'codex' })
    expect(params.agentId).toBe('codex')
    expect(params.model.length).toBeGreaterThan(0)
  })
})

function claudeEntry(): AgentPickerEntry {
  return {
    agent: 'claude',
    label: 'Claude',
    rows: [],
    surfaces: ['chat'],
    defaultSurface: 'chat',
    terminal: {},
    structured: {},
    catalog: {
      origin: 'probe',
      fetchedAt: 0,
      models: [
        {
          id: 'opus',
          label: 'Opus 5.5',
          isDefault: true,
          efforts: [
            { value: 'low', label: 'Low' },
            { value: 'high', label: 'High' },
            { value: 'ultracode', label: 'Ultracode' }
          ],
          supportsFastMode: true
        }
      ]
    }
  }
}

describe('picker draft', () => {
  it('shows the choice in the picker: effort, Ultracode and Fast', () => {
    const choice = { ...DEFAULT_TAB_CHAT_CHOICE, model: 'opus', effort: 'high', fast: true }
    expect(tabChatChoiceDraft(choice)).toEqual({
      agent: 'claude',
      surface: 'chat',
      choices: { model: 'opus', options: { effort: 'high', fastMode: 'true' } }
    })
    expect(tabChatChoiceDraft({ ...choice, ultracode: true }).choices.options?.effort).toBe(
      'ultracode'
    )
  })

  it('takes a pick with its labels, keeping the level under Ultracode', () => {
    const entry = claudeEntry()
    const high = tabChatChoiceFromPick(
      DEFAULT_TAB_CHAT_CHOICE,
      'claude',
      { agent: 'claude', surface: 'chat', choices: { model: 'opus', options: { effort: 'high' } } },
      entry
    )
    expect(high).toEqual({
      agent: 'claude',
      model: 'opus',
      effort: 'high',
      fast: false,
      ultracode: false,
      modelLabel: 'Opus 5.5',
      effortLabel: 'High'
    })
    const ultra = tabChatChoiceFromPick(
      high,
      'claude',
      {
        agent: 'claude',
        surface: 'chat',
        choices: { model: 'opus', options: { effort: 'ultracode', fastMode: 'true' } }
      },
      entry
    )
    expect(ultra).toMatchObject({ effort: 'high', ultracode: true, fast: true })
    // Quick answers never see Ultracode.
    expect(tabChatGenerationParams(ultra)).toEqual({
      agentId: 'claude',
      model: 'opus',
      thinkingLevel: 'high'
    })
  })

  it("keeps Codex's service tier and reads its fast tier as Fast", () => {
    const pick = tabChatChoiceFromPick(DEFAULT_TAB_CHAT_CHOICE, 'codex', {
      agent: 'codex',
      surface: 'chat',
      choices: { model: 'gpt-5.5', options: { serviceTier: 'fast' } }
    })
    expect(pick).toMatchObject({ agent: 'codex', fast: true, serviceTier: 'fast' })
    expect(tabChatChoiceDraft(pick).choices.options).toEqual({ serviceTier: 'fast' })
  })

  it('starts the room agent with the model, effort, Fast and Ultracode', () => {
    const inputs = tabChatLaunchInputs({
      agent: 'claude',
      model: 'opus',
      effort: 'high',
      fast: true,
      ultracode: true
    })
    const chat = inputs.chatSessionOptions ?? inputs.sessionOptions
    expect(chat).toMatchObject({ model: 'opus', effort: 'ultracode', fastMode: 'true' })
  })
})
