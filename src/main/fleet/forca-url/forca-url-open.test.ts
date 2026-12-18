import { beforeEach, describe, expect, it, vi } from 'vitest'

const handlers = new Map<string, (event: { sender: unknown }) => unknown>()
const send = vi.fn()
const once = vi.fn()
const contents = { send, once, isDestroyed: () => false }
let window: { webContents: typeof contents } | null = { webContents: contents }

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (event: { sender: unknown }) => unknown) =>
      handlers.set(channel, handler)
  }
}))
vi.mock('../../startup/main-window/main-window-actions', () => ({ focusExistingWindow: vi.fn() }))
vi.mock('../../window/app-window-registry', () => ({ mainWindow: () => window }))

const { openForcaUrlInApp, registerForcaUrlIpc, resetForcaUrlOpenForTests } =
  await import('./forca-url-open')
const { openForcaUrlOnHost } = await import('./forca-url-port')

function takePending(sender: unknown = contents): unknown {
  return handlers.get('fleet:forcaUrl:takePending')?.({ sender })
}

describe('opening forca:// URLs in the window', () => {
  beforeEach(() => {
    resetForcaUrlOpenForTests()
    send.mockClear()
    window = { webContents: contents }
    registerForcaUrlIpc()
  })

  it('keeps URLs until the window listens, then hands them over once', () => {
    expect(openForcaUrlInApp(' forca://settings ')).toEqual({ ok: true })
    expect(send).not.toHaveBeenCalled()
    expect(takePending()).toEqual(['forca://settings'])
    expect(takePending()).toEqual([])
  })

  it('sends straight to a listening window', () => {
    takePending()
    openForcaUrlInApp('forca://tasks/FOR-12')
    expect(send).toHaveBeenCalledWith('fleet:forcaUrl:open', 'forca://tasks/FOR-12')
  })

  it('refuses text that names no place', () => {
    takePending()
    expect(openForcaUrlInApp('javascript:alert(1)')).toEqual({ ok: false, reason: 'not-a-place' })
    expect(openForcaUrlInApp('forca://nowhere')).toEqual({ ok: false, reason: 'not-a-place' })
    expect(send).not.toHaveBeenCalled()
  })

  it('gives the queue only to the main window', () => {
    openForcaUrlInApp('forca://links')
    expect(takePending({ other: true })).toEqual([])
    expect(takePending()).toEqual(['forca://links'])
  })

  it('stops sending after the window starts to reload', () => {
    takePending()
    const onReload = once.mock.calls.at(-1)?.[1]
    onReload?.()
    openForcaUrlInApp('forca://focus')
    expect(send).not.toHaveBeenCalled()
    expect(takePending()).toEqual(['forca://focus'])
  })

  it('reaches the opener through the runtime port', () => {
    takePending()
    expect(openForcaUrlOnHost('forca://newtab')).toEqual({ ok: true })
    expect(send).toHaveBeenCalledWith('fleet:forcaUrl:open', 'forca://newtab')
  })
})
