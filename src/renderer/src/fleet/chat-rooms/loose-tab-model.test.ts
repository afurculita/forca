import { describe, expect, it } from 'vitest'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isLooseTab } from './loose-tab-model'

const W = 'w1'

function tab(id: string, groupId: string, contentType: Tab['contentType'] = 'terminal'): Tab {
  return {
    id,
    entityId: `e-${id}`,
    groupId,
    worktreeId: W,
    contentType,
    label: id,
    customLabel: null,
    color: null,
    sortOrder: 0,
    createdAt: 0
  }
}

describe('isLooseTab', () => {
  const at = 1
  const links = {
    a1: { chat: 'tab:chatA', by: 'agent', at },
    gone1: { chat: 'session:deleted', by: 'agent', at }
  } as const
  const shared = { dev: { at } }
  const pages = ['a1', 'gone1', 'dev', 'loose'].map((id) => tab(id, 'R', 'browser'))
  const all = [tab('chatA', 'L'), tab('chatB', 'L'), ...pages]
  const check = (tabId: string, list = all) => isLooseTab({ tabId, tabs: list, links, shared })

  it('is a tab no open chat owns, not shared and not a chat itself', () => {
    expect(check('loose')).toBe(true)
    expect(check('gone1')).toBe(true)
    expect(check('a1')).toBe(false)
    expect(check('dev')).toBe(false)
    expect(check('chatA')).toBe(false)
    expect(check('missing')).toBe(false)
  })

  it('counts a tab whose chat closed as loose', () => {
    expect(
      check(
        'a1',
        all.filter((entry) => entry.id !== 'chatA')
      )
    ).toBe(true)
  })
})
