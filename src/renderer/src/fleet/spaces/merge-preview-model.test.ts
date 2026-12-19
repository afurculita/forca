import { describe, expect, it } from 'vitest'
import { fixConflictsPrompt, mergeBlock, type ReadyPreview } from './merge-preview-model'

const preview = (over: Partial<ReadyPreview> = {}): ReadyPreview => ({
  ok: true,
  parentBranch: 'main',
  childBranch: 'fix-login',
  compare: { baseRef: 'main', baseOid: 'a', compareRef: 'fix-login', headOid: 'b', mergeBase: 'a' },
  commits: [{ oid: 'b', subject: 'Fix login' }],
  commitCount: 1,
  files: [{ path: 'a.ts', status: 'modified', added: 1, removed: 1 }],
  fileCount: 1,
  added: 1,
  removed: 1,
  childEdits: [],
  childEditCount: 0,
  parentClash: [],
  conflicts: [],
  ...over
})

describe('mergeBlock', () => {
  it('lets a clean child merge', () => {
    expect(mergeBlock(preview(), false)).toBeNull()
  })

  it('puts a running agent first, then parent edits, clashes and child edits', () => {
    const all = preview({ parentClash: ['a.ts'], conflicts: ['a.ts'], childEditCount: 2 })
    expect(mergeBlock(all, true)).toBe('still-working')
    expect(mergeBlock(all, false)).toBe('open-parent')
    expect(mergeBlock({ ...all, parentClash: [] }, false)).toBe('ask-agent')
    expect(mergeBlock({ ...all, parentClash: [], conflicts: [] }, false)).toBe('commit-and-merge')
  })

  it('asks the agent to rebase and fix the named files', () => {
    expect(fixConflictsPrompt('main', ['a.ts', 'b.ts'])).toMatch(
      /^Rebase this branch onto main and fix the conflicts in a\.ts, b\.ts\./
    )
  })
})
