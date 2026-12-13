import { describe, expect, it } from 'vitest'
import {
  composeAgentMemoryFact,
  matchAgentMemoryFacts,
  refuseAgentMemoryFact,
  searchAgentMemoryText,
  speaksForPerson
} from './agent-memory-facts'
import {
  addAgentMemoryInboxEntry,
  parseAgentMemoryInbox,
  removeAgentMemoryInboxEntries
} from './agent-memory-inbox'
import { claudeAutoMemoryFact, claudeProjectFolderName } from './claude-auto-memory-import'

const MEMORY = [
  '# Memory',
  '',
  '- 2026-12-01 Prefers: replies in simple English, short sentences · from: Codex chat',
  '- 2026-12-02 Lesson: the staging deploy needs the VPN turned on first'
].join('\n')

describe('refuseAgentMemoryFact', () => {
  it('refuses secrets, repeats and near repeats', () => {
    expect(
      refuseAgentMemoryFact(
        MEMORY,
        'Fact: the key is sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789'
      )
    ).toEqual({
      reason: 'secret'
    })
    expect(
      refuseAgentMemoryFact(MEMORY, 'Prefers: replies in simple English, short sentences')
    ).toMatchObject({
      reason: 'duplicate'
    })
    expect(
      refuseAgentMemoryFact(MEMORY, 'Lesson: staging deploy needs the VPN turned on')
    ).toMatchObject({
      reason: 'similar'
    })
    expect(refuseAgentMemoryFact(MEMORY, 'Decided: drop Redis from the stack')).toBeNull()
  })
})

describe('composeAgentMemoryFact', () => {
  it('adds the kind word once and flags lines that speak for the person', () => {
    expect(composeAgentMemoryFact('  answer   in English ', 'preference')).toBe(
      'Prefers: answer in English'
    )
    expect(composeAgentMemoryFact('Rule: never push to main', 'fact')).toBe(
      'Rule: never push to main'
    )
    expect(speaksForPerson('Prefers: answer in English')).toBe(true)
    expect(speaksForPerson('Lesson: the build needs Node 22')).toBe(false)
  })
})

describe('matchAgentMemoryFacts', () => {
  it('matches lines holding every word', () => {
    expect(matchAgentMemoryFacts(MEMORY, 'staging VPN').map((fact) => fact.date)).toEqual([
      '2026-12-02'
    ])
    expect(matchAgentMemoryFacts(MEMORY, 'staging redis')).toHaveLength(0)
  })
})

describe('agent memory inbox', () => {
  it('numbers entries the same way when listing and removing', () => {
    let inbox = '# Memory inbox\n\nSome prose.\n'
    inbox = addAgentMemoryInboxEntry(inbox, {
      scopeKey: 'you',
      date: '2026-12-13',
      text: 'Prefers: tabs over spaces',
      source: 'Claude chat "setup"'
    })
    inbox = addAgentMemoryInboxEntry(inbox, {
      scopeKey: 'project:github.com-org-repo',
      date: null,
      text: 'Decided: drop Redis',
      source: null
    })
    expect(
      addAgentMemoryInboxEntry(inbox, {
        scopeKey: 'you',
        date: null,
        text: 'Prefers: tabs over spaces',
        source: null
      })
    ).toBe(inbox)
    const entries = parseAgentMemoryInbox(inbox)
    expect(entries.map((entry) => [entry.number, entry.scopeKey, entry.source])).toEqual([
      [1, 'you', 'Claude chat "setup"'],
      [2, 'project:github.com-org-repo', null]
    ])
    const left = parseAgentMemoryInbox(removeAgentMemoryInboxEntries(inbox, new Set([1])))
    expect(left.map((entry) => entry.text)).toEqual(['Decided: drop Redis'])
  })
})

describe('claudeAutoMemoryFact', () => {
  it('reads the description and type from nested frontmatter', () => {
    const file = [
      '---',
      'name: simple-english',
      'description: Write replies in simple everyday English',
      'metadata:',
      '  type: feedback',
      '---',
      '',
      'Body text.'
    ].join('\n')
    expect(claudeAutoMemoryFact('simple-english.md', file)).toEqual({
      scope: 'project',
      fact: 'Rule: Write replies in simple everyday English'
    })
    const quoted = '---\ndescription: "Called the old layout \\"a mess\\""\ntype: user\n---\n'
    expect(claudeAutoMemoryFact('layout.md', quoted)).toEqual({
      scope: 'you',
      fact: 'Fact: Called the old layout "a mess"'
    })
    expect(claudeAutoMemoryFact('MEMORY.md', file)).toBeNull()
    expect(claudeAutoMemoryFact('notes.md', '# Title\n\n- Uses pnpm workspaces\n')).toEqual({
      scope: 'project',
      fact: 'Fact: Uses pnpm workspaces'
    })
    expect(claudeProjectFolderName('/Users/a/Developer/my.repo')).toBe('-Users-a-Developer-my-repo')
  })
})

describe('searchAgentMemoryText', () => {
  it('matches word starts, and short words only when nothing longer was asked', () => {
    const text = [
      '# Memory',
      '<!-- One line per fact. Change it with `orca memory`. -->',
      '- 2026-12-13 Lesson: memtest note check, undo me',
      '- 2026-12-13 Fact: the memory file is shared'
    ].join('\n')
    expect(searchAgentMemoryText(text, 'undo me').map(({ line }) => line)).toEqual([
      '- 2026-12-13 Lesson: memtest note check, undo me'
    ])
    expect(searchAgentMemoryText(text, 'emory')).toEqual([])
  })
})

describe('searchAgentMemoryText word forms', () => {
  it('finds a word in its other forms', () => {
    const text =
      '- 2026-12-13 Lesson: deploy to staging first\n- 2026-12-13 Fact: tests run nightly'
    expect(searchAgentMemoryText(text, 'deploying').map((hit) => hit.line)).toEqual([
      '- 2026-12-13 Lesson: deploy to staging first'
    ])
    expect(searchAgentMemoryText(text, 'deployed')).toHaveLength(1)
    expect(searchAgentMemoryText(text, 'tests')).toHaveLength(1)
  })
})
