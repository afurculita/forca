import { describe, expect, it } from 'vitest'
import {
  changeClaudePermissionRulesText,
  readClaudePermissionRulesText
} from './claude-permission-rules-document'

const PATH = '/repo/.claude/settings.json'

function text(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

describe('readClaudePermissionRulesText', () => {
  it('reads a missing file as no rules', () => {
    expect(readClaudePermissionRulesText(PATH, null)).toEqual({
      path: PATH,
      exists: false,
      status: 'ok',
      rules: { allow: [], ask: [], deny: [] },
      listProblems: {},
      hiddenEntries: {}
    })
  })

  it('reads each list', () => {
    const file = readClaudePermissionRulesText(
      PATH,
      text({ permissions: { allow: ['Bash(npm test:*)'], deny: ['Read(./.env)'] } })
    )
    expect(file.rules).toEqual({ allow: ['Bash(npm test:*)'], ask: [], deny: ['Read(./.env)'] })
    expect(file.status).toBe('ok')
  })

  it('marks text that does not parse, or is not an object, as invalid', () => {
    expect(readClaudePermissionRulesText(PATH, '{ "permissions": ').status).toBe('invalid-json')
    expect(readClaudePermissionRulesText(PATH, '[]').status).toBe('invalid-json')
  })

  it('marks a permissions value that is not an object', () => {
    expect(readClaudePermissionRulesText(PATH, text({ permissions: ['Bash'] })).status).toBe(
      'invalid-permissions'
    )
  })

  it('shows the text entries of a mixed list and flags a list that is not an array', () => {
    const file = readClaudePermissionRulesText(
      PATH,
      text({ permissions: { allow: ['Bash', 5, null], ask: 'Bash' } })
    )
    expect(file.rules.allow).toEqual(['Bash'])
    expect(file.hiddenEntries).toEqual({ allow: 2 })
    expect(file.listProblems).toEqual({ ask: 'not-a-list' })
  })

  it('reads a file saved with a byte order mark', () => {
    const file = readClaudePermissionRulesText(PATH, `﻿${text({ permissions: { ask: ['Bash'] } })}`)
    expect(file.rules.ask).toEqual(['Bash'])
  })
})

describe('changeClaudePermissionRulesText', () => {
  it('creates the file with the rule when it is missing', () => {
    expect(
      changeClaudePermissionRulesText(null, { list: 'allow', action: 'add', rule: ' Bash ' })
    ).toEqual({ ok: true, text: text({ permissions: { allow: ['Bash'] } }) })
  })

  it('keeps every other key, and the order of keys, when adding', () => {
    const before = text({
      model: 'opus',
      permissions: { deny: ['Read(./.env)'], defaultMode: 'plan', additionalDirectories: ['../x'] },
      env: { A: '1' }
    })
    const result = changeClaudePermissionRulesText(before, {
      list: 'deny',
      action: 'add',
      rule: 'WebFetch(domain:example.com)'
    })
    expect(result).toEqual({
      ok: true,
      text: text({
        model: 'opus',
        permissions: {
          deny: ['Read(./.env)', 'WebFetch(domain:example.com)'],
          defaultMode: 'plan',
          additionalDirectories: ['../x']
        },
        env: { A: '1' }
      })
    })
  })

  it('adds a new list after the existing permissions keys', () => {
    const result = changeClaudePermissionRulesText(text({ permissions: { defaultMode: 'plan' } }), {
      list: 'ask',
      action: 'add',
      rule: 'Bash'
    })
    expect(result.ok && result.text).toBe(
      text({ permissions: { defaultMode: 'plan', ask: ['Bash'] } })
    )
  })

  it('removes one rule and leaves an empty list in place', () => {
    const before = text({ permissions: { allow: ['Bash'], ask: ['Edit'] }, theme: 'dark' })
    const result = changeClaudePermissionRulesText(before, {
      list: 'allow',
      action: 'remove',
      rule: 'Bash'
    })
    expect(result.ok && result.text).toBe(
      text({ permissions: { allow: [], ask: ['Edit'] }, theme: 'dark' })
    )
  })

  it('keeps entries that are not text', () => {
    const before = text({ permissions: { allow: ['Bash', 5] } })
    const added = changeClaudePermissionRulesText(before, {
      list: 'allow',
      action: 'add',
      rule: 'Edit'
    })
    expect(added.ok && added.text).toBe(text({ permissions: { allow: ['Bash', 5, 'Edit'] } }))
    const removed = changeClaudePermissionRulesText(before, {
      list: 'allow',
      action: 'remove',
      rule: 'Bash'
    })
    expect(removed.ok && removed.text).toBe(text({ permissions: { allow: [5] } }))
  })

  it('keeps a byte order mark', () => {
    const result = changeClaudePermissionRulesText(`﻿${text({})}`, {
      list: 'allow',
      action: 'add',
      rule: 'Bash'
    })
    expect(result.ok && result.text).toBe(`﻿${text({ permissions: { allow: ['Bash'] } })}`)
  })

  it('refuses to write a file that does not parse', () => {
    for (const before of ['{ "model": ', '[]', '"text"']) {
      expect(
        changeClaudePermissionRulesText(before, { list: 'allow', action: 'add', rule: 'Bash' })
      ).toEqual({ ok: false, reason: 'invalid-json' })
    }
  })

  it('refuses writes that would drop a permissions value or list it cannot read', () => {
    expect(
      changeClaudePermissionRulesText(text({ permissions: 'all' }), {
        list: 'allow',
        action: 'add',
        rule: 'Bash'
      })
    ).toEqual({ ok: false, reason: 'invalid-permissions' })
    expect(
      changeClaudePermissionRulesText(text({ permissions: { allow: { Bash: true } } }), {
        list: 'allow',
        action: 'add',
        rule: 'Bash'
      })
    ).toEqual({ ok: false, reason: 'not-a-list' })
  })

  it('refuses a duplicate in the same list, but not in another list', () => {
    const before = text({ permissions: { allow: ['Bash'] } })
    expect(
      changeClaudePermissionRulesText(before, { list: 'allow', action: 'add', rule: 'Bash ' })
    ).toEqual({ ok: false, reason: 'duplicate' })
    expect(
      changeClaudePermissionRulesText(before, { list: 'deny', action: 'add', rule: 'Bash' }).ok
    ).toBe(true)
  })

  it('refuses an invalid rule and removing a rule that is not there', () => {
    expect(
      changeClaudePermissionRulesText(null, { list: 'allow', action: 'add', rule: 'Bash(' })
    ).toEqual({ ok: false, reason: 'invalid-rule' })
    expect(
      changeClaudePermissionRulesText(null, { list: 'allow', action: 'remove', rule: 'Bash' })
    ).toEqual({ ok: false, reason: 'not-found' })
  })
})
