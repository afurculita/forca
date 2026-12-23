import { DEFAULT_SPACE_SECTIONS } from './space-sections'
import { describe, expect, it } from 'vitest'
import {
  DAY_MS,
  dockedSpaces,
  moveDocked,
  pagesToSleep,
  parseSpacesSaved,
  showsInToday,
  stepSpace,
  toggleDocked
} from './spaces-model'

describe('parseSpacesSaved', () => {
  it('keeps good values and drops broken ones', () => {
    expect(
      parseSpacesSaved({
        on: true,
        docked: ['a', 3, 'b'],
        lastWorktree: { a: 'a::/x', b: 7 },
        sleepAfter: '2h',
        needsYou: false,
        finishedAfterMs: -1,
        swipeOn: false,
        sidebarOnlyTabs: false,
        foldedGroups: ['g1', 4],
        chatSort: 'sideways'
      })
    ).toEqual({
      on: true,
      docked: ['a', 'b'],
      lastWorktree: { a: 'a::/x' },
      sleepAfter: '30m',
      needsYou: false,
      finishedAfterMs: DAY_MS,
      swipeOn: false,
      sidebarOnlyTabs: false,
      foldedGroups: ['g1'],
      linksIn: 'space',
      chatSort: 'attention',
      sheetView: 'tree',
      sections: DEFAULT_SPACE_SECTIONS
    })
    expect(parseSpacesSaved({ chatSort: 'workspace' }).chatSort).toBe('workspace')
    expect(parseSpacesSaved({ sheetView: 'groups' }).sheetView).toBe('groups')
    expect(parseSpacesSaved('junk')).toMatchObject({
      on: false,
      docked: null,
      sleepAfter: '30m',
      swipeOn: true
    })
  })
})

describe('moveDocked', () => {
  it('swaps a space with its neighbour and keeps the ends', () => {
    expect(moveDocked(['a', 'b', 'c'], ['a', 'b', 'c', 'd'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moveDocked(['a', 'b', 'c'], ['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c'])
    // Nothing saved yet: starts from the first spaces, as the dock shows them.
    expect(moveDocked(null, ['a', 'b'], 'a', 1)).toEqual(['b', 'a'])
  })
})

describe('dockedSpaces', () => {
  const spaces = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

  it('starts with the first five spaces until the person changes the dock', () => {
    expect(dockedSpaces(null, spaces)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(toggleDocked(null, spaces, 'b')).toEqual(['a', 'c', 'd', 'e'])
    expect(toggleDocked(['a'], spaces, 'g')).toEqual(['a', 'g'])
  })
})

describe('stepSpace', () => {
  it('moves one space along the dock and stops at the ends', () => {
    expect(stepSpace(['a', 'b', 'c'], 'b', 1)).toBe('c')
    expect(stepSpace(['a', 'b', 'c'], 'b', -1)).toBe('a')
    expect(stepSpace(['a', 'b', 'c'], 'c', 1)).toBeNull()
    expect(stepSpace(['a', 'b', 'c'], 'x', -1)).toBe('c')
  })
})

describe('showsInToday', () => {
  it('drops a finished chat a day after it finished, and keeps live ones', () => {
    const now = 10 * DAY_MS
    expect(showsInToday({ state: 'done', finishedAt: now - DAY_MS + 1 }, now, DAY_MS)).toBe(true)
    expect(showsInToday({ state: 'done', finishedAt: now - DAY_MS }, now, DAY_MS)).toBe(false)
    expect(showsInToday({ state: 'waiting', finishedAt: 0 }, now, DAY_MS)).toBe(true)
  })
})

describe('pagesToSleep', () => {
  const page = { space: 'a', running: false, roomBusy: false }
  const base = { leftAt: { a: 0 }, current: 'b', now: 30 * 60_000, sleepMs: 30 * 60_000 }

  it('sleeps idle room pages of a space left long enough ago', () => {
    expect(pagesToSleep({ ...base, candidates: [{ ...page, pageId: 'p' }] })).toEqual(['p'])
    expect(
      pagesToSleep({ ...base, now: 29 * 60_000, candidates: [{ ...page, pageId: 'p' }] })
    ).toEqual([])
  })

  it('never sleeps the space on screen, a running tab, a busy room, or with Never picked', () => {
    const candidates = [
      { ...page, pageId: 'running', running: true },
      { ...page, pageId: 'busy', roomBusy: true },
      { ...page, pageId: 'here', space: 'b' },
      { ...page, pageId: 'never-left', space: 'c' }
    ]
    expect(pagesToSleep({ ...base, candidates })).toEqual([])
    expect(
      pagesToSleep({ ...base, sleepMs: null, candidates: [{ ...page, pageId: 'p' }] })
    ).toEqual([])
  })
})
