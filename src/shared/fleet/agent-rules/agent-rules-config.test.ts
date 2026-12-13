import { describe, expect, it } from 'vitest'
import {
  agentRuleSetFor,
  agentRulesToImport,
  changeAgentRulesConfig,
  normalizeAgentRulesConfig
} from './agent-rules-config'

const project = { repo: 'r1', path: '/work/app' }

describe('agent rules config', () => {
  it('keeps only valid text rules, once each, and projects with a folder', () => {
    const config = normalizeAgentRulesConfig({
      all: { allow: ['Bash(ls:*)', ' Bash(ls:*) ', 7, 'Bash(', ''], deny: 'rm' },
      projects: { r1: { path: '/work/app', ask: ['Edit'] }, r2: { ask: ['Edit'] } }
    })
    expect(config).toEqual({
      all: { allow: ['Bash(ls:*)'], ask: [], deny: [] },
      projects: { r1: { path: '/work/app', allow: [], ask: ['Edit'], deny: [] } }
    })
  })

  it('a rule lives in one list: adding it to another moves it', () => {
    let config = normalizeAgentRulesConfig(null)
    const add = (list: 'allow' | 'deny', rule: string) => {
      const result = changeAgentRulesConfig(config, { project, list, action: 'add', rule })
      if (!result.ok) {
        throw new Error(result.reason)
      }
      config = result.config
      return result.rules
    }
    add('allow', 'Bash(git push:*)')
    expect(add('deny', 'Bash(git push:*)')).toEqual({
      allow: [],
      ask: [],
      deny: ['Bash(git push:*)']
    })
    expect(
      changeAgentRulesConfig(config, {
        project,
        list: 'deny',
        action: 'add',
        rule: 'Bash(git push:*)'
      })
    ).toEqual({ ok: false, reason: 'duplicate' })
    expect(
      changeAgentRulesConfig(config, { project: null, list: 'allow', action: 'add', rule: 'Bash(' })
    ).toEqual({ ok: false, reason: 'invalid-rule' })
    // Removing a project's last rule forgets the project.
    const removed = changeAgentRulesConfig(config, {
      project,
      list: 'deny',
      action: 'remove',
      rule: 'Bash(git push:*)'
    })
    expect(removed.ok && removed.config.projects).toEqual({})
  })

  it('a call in two projects meets both their rules', () => {
    const config = normalizeAgentRulesConfig({
      all: { deny: ['Bash(rm:*)'] },
      projects: {
        a: { path: '/a', allow: ['Edit'] },
        b: { path: '/a/b', allow: ['Edit', 'Read'] }
      }
    })
    expect(agentRuleSetFor(config, ['a', 'b']).project).toEqual({
      allow: ['Edit', 'Read'],
      ask: [],
      deny: []
    })
    expect(agentRuleSetFor(config, []).project).toBeNull()
  })

  it('imports each new Claude rule once, where it is strictest', () => {
    const existing = { allow: ['Bash(ls:*)'], ask: [], deny: [] }
    expect(
      agentRulesToImport(existing, [
        { allow: ['Bash(ls:*)', 'Bash(git push:*)'] },
        { deny: ['Bash(git push:*)', 'Read(.env)'], ask: ['WebFetch'] }
      ])
    ).toEqual([
      { list: 'deny', rule: 'Bash(git push:*)' },
      { list: 'deny', rule: 'Read(.env)' },
      { list: 'ask', rule: 'WebFetch' }
    ])
  })
})
