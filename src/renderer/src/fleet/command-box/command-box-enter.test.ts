// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const startQuickChat = vi.fn()
const state: { listSlot: HTMLElement | null } = { listSlot: null }

vi.mock('@/store', () => ({ useAppStore: { getState: () => ({ activeWorktreeId: 'wt-1' }) } }))
vi.mock('../chat-rooms/quick-chat/quick-chat-launch', () => ({
  startQuickChat: (...args: unknown[]) => startQuickChat(...args)
}))
vi.mock('../start-box/start-box-store', () => ({
  dismissStartBox: vi.fn(),
  useStartBox: { getState: () => state }
}))
vi.mock('./command-box-composer-store', () => ({
  clearCommandBoxText: vi.fn(),
  sendCommandBoxMessage: () => false
}))
vi.mock('./command-box-composer-dom', () => ({ listField: () => null }))
vi.mock('./command-box-model-pick', () => ({
  useCommandBoxModel: { getState: () => ({ pick: null }) }
}))

const { commandBoxEnter, commandBoxSend, composerMenuOpen } = await import('./command-box-enter')

function list(html: string): HTMLElement {
  const slot = document.createElement('div')
  slot.innerHTML = html
  document.body.append(slot)
  state.listSlot = slot
  return slot
}

beforeEach(() => {
  startQuickChat.mockClear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-21T10:00:00Z'))
})
afterEach(() => {
  document.body.innerHTML = ''
  state.listSlot = null
  vi.useRealTimers()
})

describe('commandBoxEnter', () => {
  it('starts a chat at once when the list has no Ask row yet (agents still loading)', () => {
    list('<button role="option" aria-selected="true">Search Google</button>')
    commandBoxEnter({ text: 'fix the flaky test', message: true, arrowed: false })
    expect(startQuickChat).toHaveBeenCalledWith(
      expect.objectContaining({ worktreeId: 'wt-1', text: 'fix the flaky test' })
    )
  })

  it('starts a chat when the Ask row is greyed out by a launch still pending', () => {
    const slot = list(
      '<button role="option" disabled><span data-command-box-ask="agent"></span>Ask</button>'
    )
    const click = vi.fn()
    slot.querySelector('button')?.addEventListener('click', click)
    commandBoxEnter({ text: 'write the release notes', message: true, arrowed: false })
    expect(click).not.toHaveBeenCalled()
    expect(startQuickChat).toHaveBeenCalledTimes(1)
  })

  it('uses the Ask row when it is ready', () => {
    const slot = list(
      '<button role="option"><span data-command-box-ask="agent"></span>Ask Claude</button>'
    )
    const click = vi.fn()
    slot.querySelector('button')?.addEventListener('click', click)
    commandBoxEnter({ text: 'write the release notes', message: true, arrowed: false })
    expect(click).toHaveBeenCalledTimes(1)
    expect(startQuickChat).not.toHaveBeenCalled()
  })

  it('makes one chat when Enter is pressed twice on the same text', () => {
    list('')
    commandBoxEnter({ text: 'plan the import', message: true, arrowed: false })
    commandBoxEnter({ text: 'plan the import', message: true, arrowed: false })
    expect(startQuickChat).toHaveBeenCalledTimes(1)
  })

  it('starts a chat after a short wait when no row gets selected', () => {
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 16))
    list('')
    commandBoxEnter({ text: 'deploy', message: false, arrowed: false })
    expect(startQuickChat).not.toHaveBeenCalled()
    vi.advanceTimersByTime(16 * 40)
    expect(startQuickChat).toHaveBeenCalledWith(expect.objectContaining({ text: 'deploy' }))
    vi.unstubAllGlobals()
  })
})

describe('commandBoxSend', () => {
  it('starts a chat when there is no Ask row', () => {
    list('')
    commandBoxSend('summarise this page')
    expect(startQuickChat).toHaveBeenCalledTimes(1)
  })
})

describe('composerMenuOpen', () => {
  it('ignores a trigger still marked open after its menu went away', () => {
    const wrapper = document.createElement('div')
    wrapper.innerHTML = '<textarea aria-expanded="true" aria-controls="menu-1"></textarea>'
    document.body.append(wrapper)
    expect(composerMenuOpen(wrapper)).toBe(false)
  })

  it('sees a menu that is open', () => {
    const wrapper = document.createElement('div')
    wrapper.innerHTML = '<textarea aria-expanded="true" aria-controls="menu-2"></textarea>'
    const menu = document.createElement('div')
    menu.id = 'menu-2'
    // An element on screen has a box; happy-dom draws none, so give it one.
    Object.defineProperty(menu, 'getClientRects', { value: () => ({ length: 1 }) })
    document.body.append(wrapper, menu)
    expect(composerMenuOpen(wrapper)).toBe(true)
  })
})
