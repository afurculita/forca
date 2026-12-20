import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createTokenCheck } from '../src/auth.js'
import { loadConfig } from '../src/config.js'
import { ArtifactStore } from '../src/store.js'

const DAY = 24 * 60 * 60 * 1000
const dirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'artifacts-unit-'))
  dirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

const body = {
  content: '# hi',
  contentType: 'text/markdown' as const,
  fileName: 'hi.md',
  title: null
}

describe('ArtifactStore', () => {
  it('keeps artifacts across a restart', async () => {
    const dir = tempDir()
    const { item } = await new ArtifactStore(dir, DAY).create('owner-1', body, null)
    const again = new ArtifactStore(dir, DAY)
    expect(again.get(item.slug)?.ownerId).toBe('owner-1')
    expect(await again.readContent(item.slug)).toBe('# hi')
  })

  it('removes artifacts long past expiry and forgets old create answers', async () => {
    const dir = tempDir()
    let now = Date.parse('2026-01-01T00:00:00Z')
    const store = new ArtifactStore(dir, DAY, () => now)
    const old = await store.create('owner-1', body, 'key-1')
    now += 2 * DAY
    const recent = await store.create('owner-1', body, 'key-2')
    // old expired a day ago; with a half-day purge grace it goes; recent's key is still kept.
    await store.sweep(DAY / 2)
    expect(store.get(old.item.slug)).toBeNull()
    expect(store.findCreate('owner-1', 'key-2')?.slug).toBe(recent.item.slug)
    expect(readdirSync(join(dir, 'artifacts')).sort()).toEqual(
      [`${recent.item.slug}.content`, `${recent.item.slug}.json`].sort()
    )
    now += 1.5 * DAY
    await store.sweep(DAY)
    expect(store.get(recent.item.slug)?.create).toBeNull()
  })
})

describe('createTokenCheck', () => {
  it('asks relay-auth once per minute per token and refuses a 401', async () => {
    let now = 0
    let calls = 0
    const fakeFetch: typeof fetch = async (_url, init) => {
      calls += 1
      const auth = new Headers(init?.headers).get('authorization')
      return auth === 'Bearer good'
        ? Response.json({ cloud: { cloudProfileId: 'prof_1' } })
        : Response.json({ error: 'invalid_access_token' }, { status: 401 })
    }
    const check = createTokenCheck('http://auth.test', () => now, fakeFetch)
    expect(await check('good')).toBe('prof_1')
    expect(await check('good')).toBe('prof_1')
    expect(calls).toBe(1)
    now += 61_000
    expect(await check('good')).toBe('prof_1')
    expect(calls).toBe(2)
    expect(await check('bad')).toBeNull()
  })

  it('answers 503 when relay-auth cannot be reached', async () => {
    const check = createTokenCheck('http://auth.test', Date.now, async () => {
      throw new TypeError('fetch failed')
    })
    await expect(check('any')).rejects.toMatchObject({ status: 503, code: 'auth_unavailable' })
  })
})

describe('loadConfig', () => {
  it('has the deploy defaults and refuses a public URL with a path', () => {
    expect(loadConfig({})).toMatchObject({
      port: 8080,
      dataDir: '/data',
      authUrl: 'http://forca-relay-auth:8080',
      publicUrl: 'https://share.fork.works'
    })
    expect(() => loadConfig({ PUBLIC_URL: 'https://share.fork.works/x' })).toThrow(/origin/)
    expect(() => loadConfig({ PUBLIC_URL: 'http://share.fork.works' })).toThrow(/https/)
  })
})
