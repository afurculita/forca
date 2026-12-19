import { describe, expect, it } from 'vitest'
import { childStatus, finishFirst, finishSummary } from './child-finish'

const git = (commits: number, edits: number) => ({ git: true, commits, edits, againstParent: true })

describe('childStatus', () => {
  it('a branch child: commits to merge, else edits to merge, else nothing', () => {
    const base = { kind: 'branch' as const, chat: null, hasChats: true, pr: null }
    expect(childStatus({ ...base, git: git(3, 1) })).toEqual({
      word: { kind: 'to-merge', count: 3 },
      finish: 'merge'
    })
    expect(childStatus({ ...base, git: git(0, 2) })).toEqual({
      word: { kind: 'edits-to-merge' },
      finish: 'merge'
    })
    expect(childStatus({ ...base, git: git(0, 0) })).toEqual({ word: null, finish: null })
    expect(childStatus({ ...base, git: undefined })).toEqual({ word: null, finish: null })
  })

  it('a running agent greys the button; one that asked keeps it', () => {
    const base = { kind: 'branch' as const, hasChats: true, pr: null, git: git(2, 0) }
    expect(childStatus({ ...base, chat: 'working' })).toEqual({
      word: { kind: 'working' },
      finish: 'merge',
      busy: true
    })
    expect(childStatus({ ...base, git: git(0, 0), chat: 'working' })).toEqual({
      word: { kind: 'working' },
      finish: null
    })
    expect(childStatus({ ...base, chat: 'waiting' })).toEqual({
      word: { kind: 'needs-you' },
      finish: 'merge'
    })
  })

  it('a child in another repo: commits, then the PR state', () => {
    const base = { kind: 'repo' as const, chat: null, hasChats: true, git: git(2, 0) }
    expect(childStatus({ ...base, pr: null })).toEqual({
      word: { kind: 'commits', count: 2 },
      finish: 'create-pr'
    })
    expect(childStatus({ ...base, pr: 'open' })).toEqual({
      word: { kind: 'pr-open' },
      finish: null
    })
    expect(childStatus({ ...base, pr: 'merged' })).toEqual({
      word: { kind: 'pr-merged' },
      finish: 'remove'
    })
    expect(childStatus({ ...base, pr: null, git: git(2, 3) })).toEqual({
      word: { kind: 'commits', count: 2 },
      finish: 'create-pr',
      commitFirst: true
    })
  })

  it('a folder is done once its agent stopped, and not while it waits', () => {
    const base = { kind: 'folder' as const, pr: null, git: undefined }
    expect(childStatus({ ...base, chat: null, hasChats: true })).toEqual({
      word: { kind: 'done' },
      finish: 'done'
    })
    expect(childStatus({ ...base, chat: null, hasChats: false })).toEqual({
      word: null,
      finish: null
    })
    expect(childStatus({ ...base, chat: 'waiting', hasChats: true })).toEqual({
      word: { kind: 'needs-you' },
      finish: null
    })
  })
})

describe('finishFirst and finishSummary', () => {
  it('puts rows with a button first and counts them', () => {
    expect(finishFirst(['a', 'b', 'c', 'd'], (id) => id === 'c' || id === 'd')).toEqual([
      'c',
      'd',
      'a',
      'b'
    ])
    expect(
      finishSummary([
        { word: { kind: 'to-merge', count: 1 }, finish: 'merge' },
        { word: { kind: 'needs-you' }, finish: null },
        { word: null, finish: null }
      ])
    ).toEqual({ count: 1, waiting: true })
  })
})
