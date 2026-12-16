import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

// LOCAL-236: an SSH workspace's page keys its jar by the tab's profile id, so a container (a
// registry profile of its own) gets a jar per host apart from its parent profile's.

const directory = vi.hoisted(() => ({ path: '' }))

vi.mock('electron', () => ({ app: { getPath: () => directory.path } }))

vi.mock('../../../browser/sessions/profiles/browser-session-registry', () => ({
  browserSessionRegistry: {
    requireRouteBrowserProfile: (profileId: string) => {
      if (!['default', 'work-container'].includes(profileId)) {
        throw new Error('browser_route_partition_profile_unavailable')
      }
    }
  }
}))

beforeEach(async () => {
  directory.path = mkdtempSync(join(tmpdir(), 'forca-container-ssh-'))
  const { configureBrowserRoutePartitionBindingsForOrcaProfile } =
    await import('../../../browser/routing/partitions/browser-route-partition-binding-runtime')
  configureBrowserRoutePartitionBindingsForOrcaProfile({
    orcaProfileId: 'local',
    profileDirectory: directory.path
  })
})

afterEach(() => {
  rmSync(directory.path, { recursive: true, force: true })
})

it('gives a container its own jar on an SSH host, found again for Clear data', async () => {
  const { bindLocalSshBrowserPartition, boundLocalSshBrowserPartitionsForProfile } =
    await import('../../../browser/routing/local-host-partitions/local-ssh-browser-partition-bindings')
  const parentJar = bindLocalSshBrowserPartition('staging', 'default')
  const containerJar = bindLocalSshBrowserPartition('staging', 'work-container')
  expect(containerJar).not.toBe(parentJar)
  expect(boundLocalSshBrowserPartitionsForProfile(['staging', 'prod'], 'work-container')).toEqual([
    containerJar
  ])
})
