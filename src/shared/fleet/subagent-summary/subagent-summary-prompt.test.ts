import { describe, expect, it } from 'vitest'
import {
  SUBAGENT_SUMMARY_MESSAGE_CHARS,
  buildSubagentSummaryPrompt,
  parseSubagentSummaryReply,
  subagentSummaryMessageTail
} from './subagent-summary-prompt'

describe('subagent summary prompt', () => {
  it('asks about progress while running and about the result once ended', () => {
    const base = { agentId: 'a', title: 'Fix tests', message: 'Found 2 failing specs' }
    expect(
      buildSubagentSummaryPrompt({ ...base, state: 'working', tool: 'Bash: pnpm test' })
    ).toContain('still working')
    expect(buildSubagentSummaryPrompt({ ...base, state: 'completed' })).toContain(
      'has ended (completed)'
    )
  })

  it('keeps the end of a long message', () => {
    const tail = subagentSummaryMessageTail(`${'a'.repeat(SUBAGENT_SUMMARY_MESSAGE_CHARS)}END`)
    expect(tail.length).toBe(SUBAGENT_SUMMARY_MESSAGE_CHARS)
    expect(tail.endsWith('END')).toBe(true)
  })

  it('cleans the reply into one line', () => {
    expect(parseSubagentSummaryReply('  "**All 52 tests pass.**\n No changes needed."  ')).toEqual({
      text: 'All 52 tests pass. No changes needed.'
    })
    expect(parseSubagentSummaryReply('   ')).toBeNull()
  })
})
