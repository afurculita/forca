import { describe, expect, it } from 'vitest'
import { claudeTranscriptRowFrame } from '../../claude/transcripts/claude-local-command-reply'
import { forcaClaudeAwaySummaryText } from './claude-away-summary'

const row = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  type: 'system',
  subtype: 'away_summary',
  uuid: 'away-1',
  sessionId: 'session-1',
  isSidechain: false,
  content: 'The sync is done. Next, build. (turn off recaps in /config)',
  ...overrides
})

describe('forcaClaudeAwaySummaryText', () => {
  it('reads the recap without the terminal /config hint', () => {
    expect(forcaClaudeAwaySummaryText(row())).toBe('Recap: The sync is done. Next, build.')
  })

  it('ignores other rows, subagent rows and empty recaps', () => {
    expect(forcaClaudeAwaySummaryText(row({ subtype: 'local_command' }))).toBeNull()
    expect(forcaClaudeAwaySummaryText(row({ isSidechain: true }))).toBeNull()
    expect(forcaClaudeAwaySummaryText(row({ content: '(turn off recaps in /config)' }))).toBeNull()
  })

  it('replays in a chat like a /recap reply', () => {
    expect(claudeTranscriptRowFrame(row())?.message).toEqual({
      role: 'assistant',
      model: '<synthetic>',
      content: [{ type: 'text', text: 'Recap: The sync is done. Next, build.' }]
    })
  })
})
