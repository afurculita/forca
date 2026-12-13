import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addNodeToolchainFallback,
  hasOwnNpxOnPath,
  isNodeToolchainCommand,
  setNodeToolchainBin
} from './node-toolchain-path'

let scratch: string
let withNpx: string
let withoutNpx: string
const bin = '/forca/node-toolchain/node-v24/bin'

beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), 'forca-node-toolchain-'))
  withNpx = join(scratch, 'with')
  withoutNpx = join(scratch, 'without')
  mkdirSync(withNpx)
  mkdirSync(withoutNpx)
  writeFileSync(join(withNpx, 'npx'), '')
  setNodeToolchainBin(bin)
})

afterEach(() => {
  setNodeToolchainBin(null)
  rmSync(scratch, { recursive: true, force: true })
})

describe('isNodeToolchainCommand', () => {
  it('takes bare node, npx and npm in any case, with Windows extensions', () => {
    for (const command of ['node', 'npx', 'npm', 'NPX', 'npx.cmd', 'node.exe']) {
      expect(isNodeToolchainCommand(command)).toBe(true)
    }
  })

  it('leaves paths and other commands alone', () => {
    for (const command of ['/usr/local/bin/npx', './npx', 'uvx', 'pnpm', 'npx-cli']) {
      expect(isNodeToolchainCommand(command)).toBe(false)
    }
  })
})

describe('addNodeToolchainFallback', () => {
  it('puts Forca’s folder last when no other npx is on PATH', () => {
    const env = { PATH: withoutNpx }
    addNodeToolchainFallback(env, 'darwin')
    expect(env.PATH).toBe(`${withoutNpx}:${bin}`)
  })

  it('keeps PATH as it is when the user has npx', () => {
    const env = { PATH: `${withoutNpx}:${withNpx}` }
    addNodeToolchainFallback(env, 'darwin')
    expect(env.PATH).toBe(`${withoutNpx}:${withNpx}`)
  })

  it('adds the folder once', () => {
    const env = { PATH: withoutNpx }
    addNodeToolchainFallback(env, 'darwin')
    addNodeToolchainFallback(env, 'darwin')
    expect(env.PATH).toBe(`${withoutNpx}:${bin}`)
  })

  it('sets PATH when there is none', () => {
    const env: Record<string, string> = {}
    addNodeToolchainFallback(env, 'darwin')
    expect(env.PATH).toBe(bin)
  })

  it('keeps Windows’ own spelling of Path', () => {
    const env = { Path: withoutNpx }
    addNodeToolchainFallback(env, 'win32')
    expect(env).toEqual({ Path: `${withoutNpx};${bin}` })
  })

  it('does nothing before startup configures it', () => {
    setNodeToolchainBin(null)
    const env = { PATH: withoutNpx }
    addNodeToolchainFallback(env, 'darwin')
    expect(env.PATH).toBe(withoutNpx)
  })
})

describe('hasOwnNpxOnPath', () => {
  it('does not count Forca’s own folder', () => {
    setNodeToolchainBin(withNpx)
    expect(hasOwnNpxOnPath(withNpx, 'darwin')).toBe(false)
  })
})
