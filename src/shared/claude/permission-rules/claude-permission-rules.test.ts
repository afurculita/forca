import { describe, expect, it } from 'vitest'
import { validateClaudePermissionRule } from './claude-permission-rules'

describe('validateClaudePermissionRule', () => {
  it('accepts a tool name, or a tool name with content in outer parentheses', () => {
    for (const rule of [
      'Bash',
      'mcp__github',
      'mcp__github__*',
      'Bash(npm test:*)',
      'Read(./.env)',
      'WebFetch(domain:example.com)',
      'Bash(echo ")")',
      '  Edit(src/**)  '
    ]) {
      expect(validateClaudePermissionRule(rule), rule).toBeNull()
    }
  })

  it('refuses an empty rule', () => {
    expect(validateClaudePermissionRule('')).toBe('empty')
    expect(validateClaudePermissionRule('   ')).toBe('empty')
  })

  it('refuses rules without a tool name or a closing parenthesis', () => {
    for (const rule of ['(foo)', 'Bash(', 'Bash()', 'Bash(ls) x', 'Bash ls', 'Bash)']) {
      expect(validateClaudePermissionRule(rule), rule).toBe('malformed')
    }
  })
})
