import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const app = vi.hoisted(() => ({ isPackaged: false, getAppPath: () => '/repo' }))
vi.mock('electron', () => ({ app }))

const { adblockNativePath } = await import('./adblock-native')

describe('adblockNativePath', () => {
  const resourcesPath = process.resourcesPath
  afterEach(() => {
    app.isPackaged = false
    Object.defineProperty(process, 'resourcesPath', { value: resourcesPath, configurable: true })
  })

  it('picks this computer’s folder when run from source', () => {
    expect(adblockNativePath()).toBe(
      join(
        '/repo',
        'resources',
        'fleet',
        'adblock',
        `${process.platform}-${process.arch}`,
        'adblock.node'
      )
    )
  })

  it('reads the one file a packaged build carries in its Resources folder', () => {
    app.isPackaged = true
    Object.defineProperty(process, 'resourcesPath', {
      value: '/Applications/Forca.app/Contents/Resources',
      configurable: true
    })
    expect(adblockNativePath()).toBe(
      join('/Applications/Forca.app/Contents/Resources', 'fleet', 'adblock', 'adblock.node')
    )
  })
})
