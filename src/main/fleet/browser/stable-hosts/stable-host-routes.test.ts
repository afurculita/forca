import { describe, expect, it } from 'vitest'
import type { WorkspacePort } from '../../../../shared/workspace/ports/workspace-ports'
import { buildStableHostTable, connectHostFor, pickServerPort } from './stable-host-routes'

function port(
  overrides: Partial<Extract<WorkspacePort, { kind: 'workspace' }>> & { port: number }
): WorkspacePort {
  return {
    id: `p${overrides.port}`,
    kind: 'workspace',
    bindHost: '127.0.0.1',
    connectHost: '127.0.0.1',
    protocol: 'http',
    pid: 100,
    processName: 'node',
    owner: { worktreeId: 'r::/a', repoId: 'r', displayName: 'a', path: '/a', confidence: 'cwd' },
    ...overrides
  }
}

describe('buildStableHostTable', () => {
  it('maps each local workspace to its name, first one wins a clash', () => {
    const table = buildStableHostTable(
      [
        { id: 'r::/code/app', repoId: 'r', displayName: 'app', path: '/code/app' },
        { id: 'r::/wt/feat', repoId: 'r', displayName: 'feat', path: '/wt/feat' },
        { id: 'r::/other/feat', repoId: 'r', displayName: 'feat 2', path: '/other/feat' },
        { id: 'gone::/x', repoId: 'gone', displayName: 'x', path: '/x' }
      ],
      [{ id: 'r', displayName: 'App', path: '/code/app' }]
    )
    expect([...table.keys()]).toEqual(['main.app.forca.localhost', 'feat.app.forca.localhost'])
    expect(table.get('feat.app.forca.localhost')?.worktreeId).toBe('r::/wt/feat')
  })
})

const external: WorkspacePort = {
  id: 'e',
  kind: 'external',
  bindHost: '127.0.0.1',
  connectHost: '127.0.0.1',
  port: 2000,
  protocol: 'http',
  pid: 100,
  processName: 'node'
}

describe('pickServerPort', () => {
  it('skips other workspaces and Forca itself, prefers a printed address, then the lowest port', () => {
    const ports = [
      port({ port: 9000 }),
      port({ port: 36722, pid: 42 }),
      port({ port: 3000, processName: 'Electron' }),
      port({ port: 8000, advertisedUrl: 'http://localhost:8000' }),
      port({
        port: 1000,
        owner: { worktreeId: 'r::/b', repoId: 'r', displayName: 'b', path: '/b', confidence: 'cwd' }
      }),
      external
    ]
    expect(pickServerPort(ports, 'r::/a', 42)?.port).toBe(8000)
    expect(pickServerPort(ports.slice(0, 3), 'r::/a', 42)?.port).toBe(9000)
    expect(pickServerPort([], 'r::/a', 42)).toBeNull()
  })
})

describe('connectHostFor', () => {
  it('reaches a wildcard bind on loopback', () => {
    expect(connectHostFor('*')).toBe('127.0.0.1')
    expect(connectHostFor('0.0.0.0')).toBe('127.0.0.1')
    expect(connectHostFor('::')).toBe('::1')
    expect(connectHostFor('[::1]')).toBe('::1')
    expect(connectHostFor('127.0.0.1')).toBe('127.0.0.1')
  })
})
