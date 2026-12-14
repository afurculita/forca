import { describe, expect, it } from 'vitest'
import {
  DONE_SHOW_MS,
  MAX_PAGES,
  MAX_STEPS,
  agentDriveState,
  applyDriveActivity,
  trimPages,
  type PageDrive
} from './agent-drive-model'

const act = (label: string | null, active = true) => ({
  browserPageId: 'p1',
  worktreeId: 'w1',
  active,
  agentSessionId: 's1',
  actionLabel: label
})

describe('applyDriveActivity', () => {
  it('records the action and keeps distinct recent steps', () => {
    let page = applyDriveActivity(undefined, act('typing'), 1)
    page = applyDriveActivity(page, act('typing'), 2)
    page = applyDriveActivity(page, act(null), 3)
    page = applyDriveActivity(page, act('clicking'), 4)
    expect(page.action).toBe('clicking')
    expect(page.steps).toEqual(['typing', 'clicking'])
    expect(page.agentSessionId).toBe('s1')
  })

  it('keeps only the last few steps', () => {
    let page: PageDrive | undefined
    for (let i = 0; i < MAX_STEPS + 3; i++) {
      page = applyDriveActivity(page, act(`step ${i}`), i)
    }
    expect(page?.steps).toHaveLength(MAX_STEPS)
    expect(page?.steps.at(-1)).toBe(`step ${MAX_STEPS + 2}`)
  })

  it('starts a fresh run when the agent comes back, but keeps the hold', () => {
    let page = applyDriveActivity(undefined, act('typing'), 1)
    page = { ...applyDriveActivity(page, act(null, false), 2), held: true }
    page = applyDriveActivity(page, act('scrolling'), 3)
    expect(page.steps).toEqual(['scrolling'])
    expect(page.startedAt).toBe(3)
    expect(page.held).toBe(true)
  })
})

describe('agentDriveState', () => {
  const working = applyDriveActivity(undefined, act('typing'), 0)

  it('says working, needs you, done or paused', () => {
    expect(agentDriveState(working, 'working', 0)).toBe('working')
    expect(agentDriveState(working, null, 0)).toBe('working')
    expect(agentDriveState(working, 'blocked', 0)).toBe('needs')
    expect(agentDriveState(working, 'waiting', 0)).toBe('needs')
    expect(agentDriveState(working, 'done', 0)).toBe('done')
    expect(agentDriveState({ ...working, held: true }, 'blocked', 0)).toBe('paused')
  })

  it('shows done for a short while after the agent lets go', () => {
    const ended = applyDriveActivity(working, act(null, false), 100)
    expect(agentDriveState(ended, 'working', 100 + DONE_SHOW_MS - 1)).toBe('done')
    expect(agentDriveState(ended, 'working', 100 + DONE_SHOW_MS)).toBeNull()
    expect(agentDriveState(undefined, 'working', 0)).toBeNull()
  })
})

describe('trimPages', () => {
  it('keeps the newest pages and every held one', () => {
    const pages: Record<string, PageDrive> = {}
    for (let i = 0; i < MAX_PAGES + 5; i++) {
      const page = applyDriveActivity(undefined, { ...act('x'), browserPageId: `p${i}` }, i)
      pages[page.pageId] = { ...page, held: i === 0 }
    }
    const kept = trimPages(pages)
    expect(Object.keys(kept)).toHaveLength(MAX_PAGES + 1)
    expect(kept.p0).toBeDefined()
    expect(kept[`p${MAX_PAGES + 4}`]).toBeDefined()
    expect(kept.p1).toBeUndefined()
  })
})
