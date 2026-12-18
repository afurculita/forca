import { beforeEach, describe, expect, it, vi } from 'vitest'

const navigate = vi.fn(async (_url: string) => ({ kind: 'opened' }))
let ready = false
let onStoreChange: (() => void) | null = null
let onOpen: ((url: string) => void) | null = null
let pending: string[] = []

vi.mock('./navigate-forca-url', () => ({ navigateForcaUrl: navigate }))
vi.mock('@/store/index', () => ({
  useAppStore: { getState: () => ({ workspaceSessionReady: ready }) }
}))
vi.mock('@/store/use-app-store-keys', () => ({
  subscribeAppStoreKeys: (_keys: string[], listener: () => void) => {
    onStoreChange = listener
    return () => {
      onStoreChange = null
    }
  }
}))

const { takeForcaUrls } = await import('./take-forca-urls')

function installApi(): void {
  vi.stubGlobal('window', {
    api: {
      fleet: {
        forcaUrl: {
          onOpen: (listener: (url: string) => void) => {
            onOpen = listener
            return () => {
              onOpen = null
            }
          },
          takePending: async () => pending.splice(0)
        }
      }
    }
  })
}

describe('forca:// URLs from main', () => {
  beforeEach(() => {
    navigate.mockClear()
    ready = false
    onStoreChange = null
    onOpen = null
    pending = []
    installApi()
  })

  it('waits for the workspaces, then goes to queued and early links in order', async () => {
    pending = ['forca://settings']
    takeForcaUrls()
    await Promise.resolve()
    onOpen?.('forca://tasks/FOR-1')
    expect(navigate).not.toHaveBeenCalled()
    ready = true
    onStoreChange?.()
    expect(navigate.mock.calls.map(([url]) => url)).toEqual([
      'forca://settings',
      'forca://tasks/FOR-1'
    ])
  })

  it('goes at once when the workspaces are loaded, and stops on cleanup', async () => {
    ready = true
    const stop = takeForcaUrls()
    onOpen?.('forca://links')
    expect(navigate).toHaveBeenCalledWith('forca://links')
    stop()
    expect(onOpen).toBeNull()
  })

  it('does nothing without the fleet API', () => {
    vi.stubGlobal('window', { api: {} })
    expect(() => takeForcaUrls()()).not.toThrow()
  })
})
