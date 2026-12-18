import { describe, expect, it, vi } from 'vitest'

let focusTab: string | null = null
vi.mock('@/fleet/focus/focus-store', () => ({
  useFocus: { getState: () => ({ pageTab: focusTab }) }
}))
vi.mock('@/components/settings/navigation/settings-pages', () => ({
  SETTINGS_PAGES: [
    { id: 'appearance', members: ['appearance'] },
    { id: 'chat-voice', members: ['chat', 'voice'] },
    { id: 'terminal', members: ['terminal', 'quick-commands'] }
  ]
}))

const { linkForTab, linkForTabReference, workspaceLink } = await import('./tab-link')
const { settingsSectionLink } = await import('./settings-link')
const { currentPlaceLink } = await import('./current-place-link')

describe('tab links', () => {
  it('links chats, terminals and files; not pages or rooms', () => {
    expect(linkForTab({ contentType: 'agent-session', entityId: 'abc-1' })).toBe(
      'forca://chat/abc-1'
    )
    expect(linkForTab({ contentType: 'terminal', entityId: 'term-7' })).toBe(
      'forca://terminal/term-7'
    )
    expect(linkForTab({ contentType: 'editor', entityId: 'x' }, '/code/a b.ts')).toBe(
      'file:///code/a%20b.ts'
    )
    expect(linkForTab({ contentType: 'editor', entityId: 'x' }, 'git-graph::r1')).toBeNull()
    expect(linkForTab({ contentType: 'browser', entityId: 'p' })).toBeNull()
    expect(linkForTab({ contentType: 'room', entityId: 'g' })).toBeNull()
  })

  it('reads the Copy Tab ID reference, chat id from the tab id when needed', () => {
    expect(linkForTabReference({ unifiedTabId: 'structured-agent-session-s9', kind: 'chat' })).toBe(
      'forca://chat/s9'
    )
    expect(linkForTabReference({ unifiedTabId: 't1', kind: 'chat', orcaSessionId: 's2' })).toBe(
      'forca://chat/s2'
    )
    expect(linkForTabReference({ unifiedTabId: 'slot-1', kind: 'chat' })).toBeNull()
    expect(
      linkForTabReference({ unifiedTabId: 'u', kind: 'terminal', terminalTabId: 'term-2' })
    ).toBe('forca://terminal/term-2')
    expect(linkForTabReference({ unifiedTabId: 'u', kind: 'browser' })).toBeNull()
  })

  it('makes no link from an id the URL model refuses', () => {
    expect(linkForTab({ contentType: 'agent-session', entityId: 'has space' })).toBeNull()
    expect(workspaceLink('r1::/code/app')).toBe('forca://workspace/r1%3A%3A%2Fcode%2Fapp')
  })
})

describe('settings section links', () => {
  it('names the page, and the section only when the page has several', () => {
    expect(settingsSectionLink('appearance')).toBe('forca://settings/appearance')
    expect(settingsSectionLink('voice')).toBe('forca://settings/chat-voice#voice')
    expect(settingsSectionLink('terminal')).toBe('forca://settings/terminal')
    expect(settingsSectionLink('quick-commands')).toBe('forca://settings/terminal#quick-commands')
    expect(settingsSectionLink('nowhere')).toBeNull()
  })
})

describe('the link of what is on screen', () => {
  const base = {
    activeView: 'terminal' as const,
    activeWorktreeId: 'w1',
    activeGroupIdByWorktree: { w1: 'g1' },
    groupsByWorktree: {
      w1: [{ id: 'g1', worktreeId: 'w1', activeTabId: 't1', tabOrder: ['t1'] }]
    },
    unifiedTabsByWorktree: {},
    browserTabsByWorktree: {},
    openFiles: [],
    settingsNavigationTarget: null
  }

  function tab(contentType: 'terminal' | 'browser', entityId: string) {
    return {
      id: 't1',
      entityId,
      groupId: 'g1',
      worktreeId: 'w1',
      contentType,
      label: '',
      customLabel: null,
      color: null,
      sortOrder: 0,
      createdAt: 0
    }
  }

  it('uses the Focus page, then full pages, then the active tab, then the workspace', () => {
    focusTab = 'rules'
    expect(currentPlaceLink(base)).toBe('forca://focus/rules')
    focusTab = null
    expect(currentPlaceLink({ ...base, activeView: 'links' })).toBe('forca://links')
    expect(currentPlaceLink({ ...base, activeView: 'tasks' })).toBe('forca://tasks')
    expect(
      currentPlaceLink({
        ...base,
        activeView: 'settings',
        settingsNavigationTarget: { pane: 'appearance', repoId: null }
      })
    ).toBe('forca://settings/appearance')
    expect(
      currentPlaceLink({ ...base, unifiedTabsByWorktree: { w1: [tab('terminal', 'term-3')] } })
    ).toBe('forca://terminal/term-3')
    expect(currentPlaceLink(base)).toBe('forca://workspace/w1')
    expect(currentPlaceLink({ ...base, activeWorktreeId: null })).toBeNull()
  })
})
