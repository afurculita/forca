import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../node-runtime/pinned-runtime-materializer', () => ({
  materializeNodeRuntimeArchive: vi.fn(async () => {
    throw new Error('offline')
  }),
  verifyFileSha256: vi.fn()
}))
vi.mock('../../runtime/agent-session/environment/structured-agent-shell-environment', () => ({
  hostShellEnvironment: vi.fn(async () => ({ PATH: '' }))
}))

import { materializeNodeRuntimeArchive } from '../../node-runtime/pinned-runtime-materializer'
import {
  configureNodeToolchain,
  prepareNodeToolchainFor,
  resolveWithNodeToolchain
} from './node-toolchain-install'
import { setNodeToolchainBin } from './node-toolchain-path'

let userData: string

beforeEach(() => {
  userData = mkdtempSync(join(tmpdir(), 'forca-node-install-'))
  vi.mocked(materializeNodeRuntimeArchive).mockClear()
})

afterEach(() => {
  setNodeToolchainBin(null)
  rmSync(userData, { recursive: true, force: true })
})

function fakeInstalled(): void {
  const bin = join(userData, 'node-toolchain', 'node-v24.22.3-darwin-arm64', 'bin')
  mkdirSync(bin, { recursive: true })
  writeFileSync(join(bin, 'node'), '')
  writeFileSync(join(bin, 'npx'), '')
}

describe('resolveWithNodeToolchain', () => {
  it('leaves commands other than node, npx and npm alone', async () => {
    configureNodeToolchain(userData, 'darwin-arm64')
    const resolve = vi.fn(async () => '/somewhere/uvx')
    await expect(resolveWithNodeToolchain('uvx', resolve)).resolves.toBeNull()
    expect(resolve).not.toHaveBeenCalled()
    expect(materializeNodeRuntimeArchive).not.toHaveBeenCalled()
  })

  it('looks again once Forca’s Node is there', async () => {
    configureNodeToolchain(userData, 'darwin-arm64')
    fakeInstalled()
    const resolve = vi.fn(async () => '/forca/npx')
    await expect(resolveWithNodeToolchain('npx', resolve)).resolves.toBe('/forca/npx')
    expect(materializeNodeRuntimeArchive).not.toHaveBeenCalled()
  })

  it('says why when the download fails', async () => {
    configureNodeToolchain(userData, 'darwin-arm64')
    await expect(resolveWithNodeToolchain('npx', async () => null)).rejects.toThrow(
      /npx wasn’t found on this computer, and Forca couldn’t install its own Node: offline/
    )
  })

  it('does nothing on a computer with no pinned Node build', async () => {
    configureNodeToolchain(userData, 'freebsd-x64')
    await expect(resolveWithNodeToolchain('npx', async () => null)).resolves.toBeNull()
  })
})

describe('prepareNodeToolchainFor', () => {
  it('installs only for node, npx or npm servers', async () => {
    configureNodeToolchain(userData, 'darwin-arm64')
    await prepareNodeToolchainFor(['uvx', '/opt/server'])
    expect(materializeNodeRuntimeArchive).not.toHaveBeenCalled()
    await prepareNodeToolchainFor(['npx'])
    expect(materializeNodeRuntimeArchive).toHaveBeenCalledOnce()
  })

  it('never fails the launch', async () => {
    configureNodeToolchain(userData, 'darwin-arm64')
    await expect(prepareNodeToolchainFor(['npx'])).resolves.toBeUndefined()
  })
})
