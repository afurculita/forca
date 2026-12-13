import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CHAT_NAMING_CONFIG,
  chatNamingForProject,
  normalizeChatNamingConfig,
  shapeTitle,
  withTitleStyle
} from './chat-naming-style'

describe('chat naming style', () => {
  it('a project choice wins over the default, and a missing one follows it', () => {
    const config = normalizeChatNamingConfig({
      preset: 'detailed',
      renameAfterTurns: true,
      projects: { a: { preset: 'short' }, b: { renameAfterTurns: false } }
    })
    expect(chatNamingForProject(config, 'a')).toEqual({ preset: 'short', renameAfterTurns: true })
    expect(chatNamingForProject(config, 'b')).toEqual({
      preset: 'detailed',
      renameAfterTurns: false
    })
    expect(chatNamingForProject(config, 'c')).toEqual({
      preset: 'detailed',
      renameAfterTurns: true
    })
  })

  it('drops unknown presets and empty project entries', () => {
    expect(
      normalizeChatNamingConfig({ preset: 'loud', projects: { a: { preset: 'loud' } } })
    ).toEqual(DEFAULT_CHAT_NAMING_CONFIG)
  })

  it('standard adds nothing; other presets add their style and fit the limit', () => {
    expect(withTitleStyle('fix login', 'standard', 4000)).toBe('fix login')
    const styled = withTitleStyle('x'.repeat(5000), 'short', 4000)
    expect(styled.length).toBe(4000)
    expect(styled).toContain('Use 2 to 4 words')
  })

  it('cuts a long short-preset title at a word', () => {
    expect(shapeTitle('Fix the login redirect loop on the settings page', 'short')).toBe(
      'Fix the login redirect loop on the'
    )
    expect(shapeTitle('Fix the login redirect loop on the settings page', 'detailed')).toBe(
      'Fix the login redirect loop on the settings page'
    )
  })
})
