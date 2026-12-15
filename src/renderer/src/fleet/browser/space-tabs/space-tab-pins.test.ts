import { describe, expect, it } from 'vitest'
import { parseSpaceTabPins, pinTab, unpinTab } from './space-tab-pins'

const chat = { worktreeId: 'w1', tabId: 'chat' }
const term = { worktreeId: 'w2', tabId: 'term' }

describe('space tab pins', () => {
  it('pins a tab to one space only, moving it when pinned again elsewhere', () => {
    const once = pinTab({}, 'a', chat)
    expect(once).toEqual({ a: [chat] })
    const moved = pinTab(pinTab(once, 'a', term), 'b', chat)
    expect(moved).toEqual({ a: [term], b: [chat] })
  })

  it('unpins and drops spaces left empty', () => {
    expect(unpinTab({ a: [chat], b: [term] }, chat)).toEqual({ b: [term] })
  })

  it('parses saved pins and skips broken entries', () => {
    expect(parseSpaceTabPins({ pins: { a: [chat, { worktreeId: 1 }, null], b: 'x' } })).toEqual({
      pins: { a: [chat] }
    })
    expect(parseSpaceTabPins(null)).toEqual({ pins: {} })
  })
})
