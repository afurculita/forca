import { describe, expect, it } from 'vitest'
import {
  agentRowView,
  freeRowView,
  shortInstallError,
  type FirstBotInstall
} from './first-bot-row-state'

const idle: FirstBotInstall = {
  offered: true,
  installed: false,
  working: false,
  failed: false,
  error: null,
  progress: null,
  sizeLabel: '45 MB'
}

describe('agentRowView', () => {
  it('a ready agent can create at once', () => {
    expect(agentRowView(true, { ...idle, offered: false }, 'Claude')).toEqual({
      visible: true,
      creatable: true,
      note: 'Installed on this computer',
      tone: 'muted'
    })
  })

  it('an agent Forca can download says to pick it, with its size', () => {
    const view = agentRowView(false, idle, 'Codex')
    expect(view.creatable).toBe(false)
    expect(view.note).toBe('Forca downloads it for you · 45 MB')
    expect(view.blockedReason).toBe('Pick Codex to start its download.')
  })

  it('a download in progress lets Create go and shows the percent', () => {
    const view = agentRowView(false, { ...idle, working: true, progress: 42 }, 'Codex')
    expect(view.creatable).toBe(true)
    expect(view.note).toBe('Downloading Codex… 42%')
    expect(view.blockedReason).toBeUndefined()
  })

  it('a failed download says why and how to try again', () => {
    const view = agentRowView(
      false,
      { ...idle, failed: true, error: 'connect ETIMEDOUT\nat socket' },
      'Codex'
    )
    expect(view).toMatchObject({
      creatable: false,
      tone: 'error',
      note: 'Codex didn’t download: connect ETIMEDOUT. Pick it again to try again.',
      blockedReason: 'Codex didn’t download. Pick it again to try again.'
    })
  })

  it('an agent that is neither ready nor offered is hidden', () => {
    expect(agentRowView(false, { ...idle, offered: false }, 'Kimi').visible).toBe(false)
  })
})

describe('freeRowView', () => {
  it('before OpenCode is here, says to pick it', () => {
    const view = freeRowView(false, idle, { state: 'waiting' })
    expect(view).toMatchObject({
      visible: true,
      creatable: false,
      blockedReason: 'Pick the free option to start its download.'
    })
  })

  it('while downloading, Create waits for it', () => {
    const view = freeRowView(false, { ...idle, working: true }, { state: 'waiting' })
    expect(view.blockedReason).toBe('OpenCode is still downloading.')
    expect(view.note).toBe('Forca is getting OpenCode ready…')
  })

  it('a failed download says to pick it again', () => {
    const view = freeRowView(false, { ...idle, failed: true }, { state: 'waiting' })
    expect(view.tone).toBe('error')
    expect(view.blockedReason).toBe(
      'OpenCode didn’t download. Pick the free option again to try again.'
    )
  })

  it('installed and a free model found: Create goes on that model', () => {
    const view = freeRowView(true, idle, { state: 'found', model: 'opencode/big-pickle' })
    expect(view).toMatchObject({
      visible: true,
      creatable: true,
      model: 'opencode/big-pickle',
      note: 'Runs on big-pickle through OpenCode'
    })
    expect(view.blockedReason).toBeUndefined()
  })

  it('hides when OpenCode has no free model', () => {
    expect(freeRowView(true, idle, { state: 'none' }).visible).toBe(false)
  })
})

describe('shortInstallError', () => {
  it('keeps the first line and cuts long ones', () => {
    expect(shortInstallError('\n  first line \nsecond')).toBe('first line')
    expect(shortInstallError('x'.repeat(200))?.length).toBe(90)
    expect(shortInstallError(null)).toBeNull()
  })
})
