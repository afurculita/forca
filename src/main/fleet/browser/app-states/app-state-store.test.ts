import { mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import type { FleetAppStateData } from '../../../../shared/fleet/app-states'

const userData = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => userData.dir } }))

const { addAppState, readAppStateData, readAppStates, removeAppState } =
  await import('./app-state-store')

userData.dir = await mkdtemp(join(tmpdir(), 'forca-app-states-'))

afterAll(async () => {
  await rm(userData.dir, { recursive: true, force: true })
})

const data: FleetAppStateData = {
  cookies: [{ name: 'sid', value: 'secret', domain: 'localhost', sameSite: 'lax' }],
  local: [['user', 'admin']],
  session: []
}

function summary(name: string, savedAt: number) {
  return {
    name,
    origin: 'http://localhost:3000',
    savedAt,
    cookies: 1,
    localItems: 1,
    sessionItems: 0
  }
}

describe('app state store', () => {
  it('saves owner-only files, replaces a state of the same name, and deletes', async () => {
    const first = await addAppState(summary('admin', 1), data)
    const folder = join(userData.dir, 'forca-app-states')
    expect((await stat(folder)).mode & 0o777).toBe(0o700)
    for (const file of await readdir(folder)) {
      expect((await stat(join(folder, file))).mode & 0o777).toBe(0o600)
    }
    expect(await readAppStateData(first.id)).toMatchObject({ local: [['user', 'admin']] })

    const second = await addAppState(summary('admin', 2), { ...data, local: [] })
    const states = await readAppStates()
    expect(states.map((state) => state.id)).toEqual([second.id])
    expect(await readAppStateData(first.id)).toBeNull()
    expect(await readdir(folder)).not.toContain(`${first.id}.json`)

    expect(await removeAppState(second.id)).toBe(true)
    expect(await readAppStates()).toEqual([])
    expect(await readdir(folder)).toEqual(['index.json'])
    expect(await removeAppState('missing')).toBe(false)
  })
})
