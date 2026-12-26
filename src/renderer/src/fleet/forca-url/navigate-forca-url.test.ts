import { beforeEach, describe, expect, it, vi } from 'vitest'

type FakeTab = { id: string; entityId: string; contentType: string; groupId: string }
type FakeWorktree = { id: string; path: string; isArchived: boolean; hostId?: string }
type FakeRepo = { id: string; path: string; displayName: string; gitRemoteIdentity?: null }
type FakePlaces = {
  activeView: string
  activeWorktreeId: string | null
  repos: FakeRepo[]
  worktreesByRepo: Record<string, FakeWorktree[]>
  unifiedTabsByWorktree: Record<string, FakeTab[]>
}

const m = vi.hoisted(() => {
  const places: FakePlaces = {
    activeView: 'terminal',
    activeWorktreeId: null,
    repos: [],
    worktreesByRepo: {},
    unifiedTabsByWorktree: {}
  }
  const state = {
    ...places,
    openSettingsTarget: vi.fn(),
    openSettingsPage: vi.fn(),
    closeSettingsPage: vi.fn(),
    openTaskPage: vi.fn(),
    openLinksPage: vi.fn(),
    openSkillsPage: vi.fn(),
    openAutomationsPage: vi.fn(),
    openActivityPage: vi.fn(),
    openPluginsPage: vi.fn(),
    openArtifactsPage: vi.fn(),
    openMobilePage: vi.fn()
  }
  return {
    state,
    toast: vi.fn(),
    openFocusPage: vi.fn(),
    openMemoryPage: vi.fn(),
    openNewTabHere: vi.fn(),
    openTabIn: vi.fn(),
    landOutsideLink: vi.fn(async () => undefined),
    activateWorktree: vi.fn((): unknown => ({ opened: {} })),
    activateTab: vi.fn((): { status: string } => ({ status: 'activated' })),
    reopenChat: vi.fn(async () => true),
    targetItem: vi.fn(),
    openBotLink: vi.fn(),
    config: vi.fn(async (): Promise<unknown> => ({ localKeys: {} })),
    getTask: vi.fn(async (): Promise<unknown> => ({})),
    requestTaskOpen: vi.fn(),
    rpc: vi.fn(async (): Promise<unknown> => ({ opened: true }))
  }
})

vi.mock('sonner', () => ({ toast: { info: m.toast } }))
vi.mock('@/store/index', () => ({ useAppStore: { getState: () => m.state } }))
vi.mock('@/components/app-rail/app-rail-navigation', () => ({
  navigateFromRail: (intent: () => void) => intent()
}))
vi.mock('@/fleet/focus/focus-actions', () => ({ openFocusPage: m.openFocusPage }))
vi.mock('@/fleet/memory-page/memory-page-open', () => ({ openMemoryPage: m.openMemoryPage }))
vi.mock('@/fleet/browser/sidebar-tabs/open-tabs', () => ({
  openNewTabHere: m.openNewTabHere,
  openTabIn: m.openTabIn
}))
vi.mock('@/fleet/link-routing/land-link', () => ({ landOutsideLink: m.landOutsideLink }))
vi.mock('@/lib/workspace/activation/worktree-activation', () => ({
  activateAndRevealWorktreeWithOutcome: m.activateWorktree
}))
vi.mock('@/lib/workspace/search/tabs/workspace-tab-palette-activation', () => ({
  activateWorkspaceTabPaletteResult: m.activateTab
}))
vi.mock('@/lib/agent-session/open/activate-ai-vault-structured-session', () => ({
  activateAiVaultStructuredSession: m.reopenChat
}))
vi.mock('@/lib/agent-session/open/bot-link-item-target', () => ({
  targetBotLinkItem: m.targetItem
}))
vi.mock('@/app-shell/ipc-events/bot-deep-link-open', () => ({ openBotLink: m.openBotLink }))
vi.mock('@/fleet/trackers/fleet-trackers-client', () => ({
  fleetTrackersClient: () => ({ config: m.config, get: m.getTask })
}))
vi.mock('@/fleet/trackers/task-page/fleet-task-open-request', () => ({
  requestFleetTaskOpen: m.requestTaskOpen
}))
vi.mock('@/runtime/rpc/calls/runtime-rpc-call', () => ({ callRuntimeRpc: m.rpc }))

const { navigateForcaUrl } = await import('./navigate-forca-url')
const { memoryProjectSlug } = await import('./forca-url-memory-project')
const { createHash } = await import('node:crypto')

const OPENED = { kind: 'opened' }

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(m.state, {
    activeView: 'terminal',
    activeWorktreeId: null,
    repos: [],
    worktreesByRepo: {},
    unifiedTabsByWorktree: {}
  })
})

describe('navigateForcaUrl: pages', () => {
  it('opens a Settings page on its first pane, and a section inside it', async () => {
    expect(await navigateForcaUrl('forca://settings/appearance#font-size')).toEqual(OPENED)
    expect(m.state.openSettingsTarget).toHaveBeenCalledWith({
      pane: 'appearance',
      repoId: null,
      sectionId: 'font-size'
    })
    expect(m.state.openSettingsPage).toHaveBeenCalled()
  })

  it('opens the pane a section names when the page holds it', async () => {
    await navigateForcaUrl('forca://settings/chat-voice#voice')
    expect(m.state.openSettingsTarget).toHaveBeenCalledWith({ pane: 'voice', repoId: null })
  })

  it('opens plain Settings for no page or an unknown page', async () => {
    await navigateForcaUrl('forca://settings')
    await navigateForcaUrl('forca://settings/no-such-page')
    expect(m.state.openSettingsTarget).not.toHaveBeenCalled()
    expect(m.state.openSettingsPage).toHaveBeenCalledTimes(2)
  })

  it('opens the simple pages, leaving Settings first', async () => {
    m.state.activeView = 'settings'
    await navigateForcaUrl('forca://links')
    expect(m.state.closeSettingsPage).toHaveBeenCalled()
    expect(m.state.openLinksPage).toHaveBeenCalled()
    await navigateForcaUrl('forca://activity')
    expect(m.state.openActivityPage).toHaveBeenCalled()
  })

  it('does not reopen the page already in view', async () => {
    m.state.activeView = 'skills'
    await navigateForcaUrl('forca://skills')
    expect(m.state.openSkillsPage).not.toHaveBeenCalled()
  })

  it('opens Focus on its tab, Now by default', async () => {
    await navigateForcaUrl('forca://focus/rules')
    await navigateForcaUrl('forca://focus')
    expect(m.openFocusPage.mock.calls).toEqual([['rules'], ['now']])
  })

  it('opens Memory on a workspace of the named project', async () => {
    m.state.repos = [{ id: 'r1', path: '/code/forca', displayName: 'Forca' }]
    m.state.worktreesByRepo = {
      r1: [{ id: 'r1::/code/forca', path: '/code/forca', isArchived: false }]
    }
    await navigateForcaUrl('forca://memory/forca/knowledge')
    expect(m.openMemoryPage).toHaveBeenCalledWith({
      workspaceId: 'r1::/code/forca',
      tab: 'knowledge'
    })
    await navigateForcaUrl('forca://memory/unknown')
    expect(m.openMemoryPage).toHaveBeenLastCalledWith({ workspaceId: null, tab: 'memory' })
  })

  it('opens a new tab, or says a workspace is needed', async () => {
    expect(await navigateForcaUrl('forca://newtab')).toEqual({ kind: 'gone', what: 'newtab' })
    expect(m.toast).toHaveBeenCalledTimes(1)
    m.state.activeWorktreeId = 'r1::/code'
    expect(await navigateForcaUrl('forca://newtab')).toEqual(OPENED)
    expect(m.openNewTabHere).toHaveBeenCalled()
  })
})

describe('navigateForcaUrl: tasks', () => {
  it('opens the Tasks page', async () => {
    await navigateForcaUrl('forca://tasks')
    expect(m.state.openTaskPage).toHaveBeenCalledWith(
      { taskSource: 'fleet' },
      { recordTasksInteraction: true }
    )
    expect(m.requestTaskOpen).not.toHaveBeenCalled()
  })

  it('opens a task by key through its project prefix', async () => {
    m.config.mockResolvedValueOnce({ localKeys: { r1: { prefix: 'FOR', old: [] } } })
    expect(await navigateForcaUrl('forca://tasks/FOR-12')).toEqual(OPENED)
    expect(m.requestTaskOpen).toHaveBeenCalledWith({ adapter: 'local', sourceId: 'r1', id: '12' })
    expect(m.state.openTaskPage).toHaveBeenCalled()
  })

  it('says a key no project uses, or a deleted task, is gone', async () => {
    expect(await navigateForcaUrl('forca://tasks/ZZ-1')).toEqual({ kind: 'gone', what: 'task' })
    m.config.mockResolvedValueOnce({ localKeys: { r1: { prefix: 'FOR', old: [] } } })
    m.getTask.mockRejectedValueOnce(new Error('not found'))
    expect(await navigateForcaUrl('forca://tasks/FOR-99')).toEqual({ kind: 'gone', what: 'task' })
    expect(m.requestTaskOpen).not.toHaveBeenCalled()
    expect(m.toast).toHaveBeenCalledTimes(2)
  })

  it('opens a stored task link', async () => {
    await navigateForcaUrl('forca-task:///local/r1/7')
    expect(m.requestTaskOpen).toHaveBeenCalledWith({ adapter: 'local', sourceId: 'r1', id: '7' })
  })
})

describe('navigateForcaUrl: places', () => {
  const sessionId = '0b5e4c1a-2f5d-4a8e-9c3b-1d2e3f4a5b6c'

  it('activates an open chat tab and targets its item', async () => {
    m.state.unifiedTabsByWorktree = {
      w1: [{ id: 'slot-1', entityId: sessionId, contentType: 'agent-session', groupId: 'g1' }]
    }
    expect(await navigateForcaUrl(`forca://chat/${sessionId}#item-42`)).toEqual(OPENED)
    expect(m.targetItem).toHaveBeenCalledWith(sessionId, '42')
    expect(m.activateTab).toHaveBeenCalledWith(
      expect.objectContaining({ tabId: 'slot-1', worktreeId: 'w1', contentType: 'agent-session' })
    )
    expect(m.reopenChat).not.toHaveBeenCalled()
  })

  it('reopens a closed chat by session id, and is quietly gone when that fails', async () => {
    expect(await navigateForcaUrl(`forca://chat/${sessionId}`)).toEqual(OPENED)
    expect(m.reopenChat).toHaveBeenCalledWith({
      structuredSession: { sessionId, workspaceId: '' }
    })
    m.reopenChat.mockResolvedValueOnce(false)
    expect(await navigateForcaUrl(`forca://chat/${sessionId}`)).toEqual({
      kind: 'gone',
      what: 'chat'
    })
    expect(m.toast).not.toHaveBeenCalled()
  })

  it('opens a bot Home and a bot item through the bot link opener', async () => {
    await navigateForcaUrl('forca://bot/bot1')
    await navigateForcaUrl('forca://bot/bot1?botItem=3')
    expect(m.openBotLink.mock.calls).toEqual([
      [{ kind: 'home', botId: 'bot1' }],
      [{ kind: 'bot-item', botId: 'bot1', botItem: 3 }]
    ])
  })

  it('opens a workspace, or says it is gone', async () => {
    expect(await navigateForcaUrl('forca://workspace/r1%3A%3A%2Fcode')).toEqual(OPENED)
    expect(m.activateWorktree).toHaveBeenCalledWith('r1::/code')
    m.activateWorktree.mockReturnValueOnce({
      refused: { reason: 'workspace-missing', failureNotified: false }
    })
    expect(await navigateForcaUrl('forca://workspace/gone')).toEqual({
      kind: 'gone',
      what: 'workspace'
    })
    expect(m.toast).toHaveBeenCalledTimes(1)
  })

  it('activates an open terminal, or says it is closed', async () => {
    m.state.unifiedTabsByWorktree = {
      w1: [{ id: 'tab-9', entityId: 'term-9', contentType: 'terminal', groupId: 'g1' }]
    }
    expect(await navigateForcaUrl('forca://terminal/term-9')).toEqual(OPENED)
    expect(m.activateTab).toHaveBeenCalledWith(expect.objectContaining({ tabId: 'tab-9' }))
    expect(await navigateForcaUrl('forca://terminal/term-1')).toEqual({
      kind: 'gone',
      what: 'terminal'
    })
    expect(m.toast).toHaveBeenCalledTimes(1)
  })
})

describe('navigateForcaUrl: files and web', () => {
  beforeEach(() => {
    m.state.worktreesByRepo = {
      r1: [
        { id: 'r1::/code/app', path: '/code/app', isArchived: false },
        { id: 'r1::/code/app/nested', path: '/code/app/nested', isArchived: false }
      ]
    }
  })

  it('opens a file in the deepest workspace holding it, at its line', async () => {
    expect(await navigateForcaUrl('file:///code/app/nested/src/a.ts#L42C5')).toEqual(OPENED)
    expect(m.activateWorktree).toHaveBeenCalledWith('r1::/code/app/nested')
    expect(m.rpc).toHaveBeenCalledWith({ kind: 'local' }, 'files.open', {
      worktree: 'id:r1::/code/app/nested',
      relativePath: 'src/a.ts',
      navigation: 'host',
      line: 42,
      column: 5
    })
  })

  it('says a missing file is gone', async () => {
    m.rpc.mockRejectedValueOnce(new Error('ENOENT'))
    expect(await navigateForcaUrl('file:///code/app/b.ts')).toEqual({ kind: 'gone', what: 'file' })
  })

  it('opens a file outside every workspace in a browser tab, or is gone with no workspace', async () => {
    expect(await navigateForcaUrl('file:///tmp/x.html')).toEqual({ kind: 'gone', what: 'file' })
    m.state.activeWorktreeId = 'r1::/code/app'
    expect(await navigateForcaUrl('file:///tmp/x.html')).toEqual(OPENED)
    expect(m.openTabIn).toHaveBeenCalledWith('r1::/code/app', 'file:///tmp/x.html')
  })

  it('lands a web page like a link from another app', async () => {
    await navigateForcaUrl('https://example.com/a')
    expect(m.landOutsideLink).toHaveBeenCalledWith('https://example.com/a')
  })

  it('returns invalid for text that is no link', async () => {
    expect(await navigateForcaUrl('forca://nowhere')).toEqual({ kind: 'invalid' })
    expect(m.toast).toHaveBeenCalledTimes(1)
  })
})

describe('memoryProjectSlug', () => {
  it('matches main: remote key, else folder and path hash', () => {
    expect(
      memoryProjectSlug({
        path: '/x',
        gitRemoteIdentity: {
          canonicalKey: 'github.com/Org/Repo',
          remoteName: 'origin',
          remoteUrl: 'git@github.com:Org/Repo.git'
        }
      })
    ).toBe('github.com-org-repo')
    const hash = createHash('sha256').update('/code/My App').digest('hex').slice(0, 8)
    expect(memoryProjectSlug({ path: '/code/My App', gitRemoteIdentity: null })).toBe(
      `local-my-app-${hash}`
    )
  })
})
