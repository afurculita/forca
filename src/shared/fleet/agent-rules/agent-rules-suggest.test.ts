import { describe, expect, it } from 'vitest'
import { matchAgentRules } from './agent-rules-match'
import { claudeAgentRuleRequest, codexCommandAgentRuleRequest } from './agent-rules-normalize'
import { suggestAgentRule } from './agent-rules-suggest'
import { emptyAgentRuleLists } from './agent-rules-types'

describe('agent rule suggestions', () => {
  it('suggests a rule that allows the very call the card shows', () => {
    const allows = (rule: string | null, request: Parameters<typeof matchAgentRules>[1]) =>
      matchAgentRules(
        { all: { ...emptyAgentRuleLists(), allow: [rule ?? ''] }, project: null },
        request
      )?.decision
    const claude = suggestAgentRule({
      toolName: 'Bash',
      title: 'Allow Bash?',
      detail: '{"command":"pnpm test --watch"}'
    })
    expect(claude).toBe('Bash(pnpm test:*)')
    expect(
      allows(claude, claudeAgentRuleRequest('Bash', { command: 'pnpm test --watch' }, '/w'))
    ).toBe('allow')
    const codex = suggestAgentRule({
      title: 'Run a command?',
      detail: `/bin/zsh -lc 'FOO=1 git status -s'`
    })
    expect(codex).toBe('Bash(git status:*)')
    expect(
      allows(codex, codexCommandAgentRuleRequest({ command: `/bin/zsh -lc 'git status -s'` }, '/w'))
    ).toBe('allow')
    const edit = suggestAgentRule({
      toolName: 'Write',
      title: 'Allow Write?',
      detail: '{"file_path":"/w/src/a.ts"}'
    })
    expect(edit).toBe('Edit(//w/src/a.ts)')
    expect(
      allows(edit, claudeAgentRuleRequest('Write', { file_path: '/w/src/a.ts' }, '/elsewhere'))
    ).toBe('allow')
  })

  it('names the tool or server when nothing finer can be read, and nothing for an unnamed tool', () => {
    expect(suggestAgentRule({ toolName: 'mcp__linear__create_issue', title: 't' })).toBe(
      'mcp__linear__create_issue'
    )
    expect(
      suggestAgentRule({
        toolName: 'WebFetch',
        title: 't',
        detail: '{"url":"https://github.com/a"}'
      })
    ).toBe('WebFetch(domain:github.com)')
    expect(suggestAgentRule({ title: 'Edit file src/a.ts' })).toBeNull()
  })
})
