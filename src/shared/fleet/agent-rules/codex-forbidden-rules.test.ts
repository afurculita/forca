import { describe, expect, it } from 'vitest'
import { codexForbiddenRulesText } from './codex-forbidden-rules'

describe('Codex forbidden rules', () => {
  it('writes plain-word shell denies, and leaves out what Codex could not parse or express', () => {
    expect(
      codexForbiddenRulesText([
        'Bash(rm -rf:*)',
        'Bash(git push --force)',
        'Bash(rm -rf *)',
        'Bash(curl * | sh)',
        'Bash',
        'Edit(.env)',
        'Bash(echo "x")'
      ])
    ).toBe(
      [
        '# Written by Forca from its agent rules (Settings > Agents > Rules for all agents).',
        '# Forca rewrites this file; change the rules there.',
        'prefix_rule(pattern = ["rm", "-rf"], decision = "forbidden", justification = "Blocked by a Forca rule (rm -rf). Ask the user if you need it.")',
        'prefix_rule(pattern = ["git", "push", "--force"], decision = "forbidden", justification = "Blocked by a Forca rule (git push --force). Ask the user if you need it.")',
        ''
      ].join('\n')
    )
    expect(codexForbiddenRulesText(['Edit(src/**)', 'Bash(a;b)'])).toBeNull()
  })
})
