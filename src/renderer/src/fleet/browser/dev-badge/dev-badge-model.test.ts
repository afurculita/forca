import { describe, expect, it } from 'vitest'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import {
  findDevServerPort,
  findTerminalTab,
  formatUptime,
  loopbackAddressKey,
  serverKindLabel
} from './dev-badge-model'

const owner = {
  worktreeId: 'wt-1',
  repoId: 'repo-1',
  displayName: 'feat-login',
  path: '/repo/feat-login',
  confidence: 'cwd' as const
}

function port(partial: Partial<WorkspacePort> & { port: number }): WorkspacePort {
  return {
    id: `p-${partial.port}`,
    bindHost: '127.0.0.1',
    connectHost: 'localhost',
    protocol: 'http',
    kind: 'workspace',
    owner,
    ...partial
  } as WorkspacePort
}

describe('findDevServerPort', () => {
  const ports = [
    port({ port: 3000, pid: 10, processName: 'node' }),
    port({ port: 5173, pid: 11, processName: 'node' }),
    { ...port({ port: 4000, pid: 12, processName: 'Electron' }) }
  ]
  it('matches a loopback page to its port', () => {
    expect(findDevServerPort('http://localhost:3000/login', ports)?.pid).toBe(10)
    expect(findDevServerPort('http://127.0.0.1:5173/', ports)?.pid).toBe(11)
  })
  it('ignores pages that are not local, have no port, or are served by Forca itself', () => {
    expect(findDevServerPort('https://example.com:3000/', ports)).toBeNull()
    expect(findDevServerPort('http://localhost/', ports)).toBeNull()
    expect(findDevServerPort('http://localhost:4000/', ports)).toBeNull()
    expect(findDevServerPort('http://localhost:9999/', ports)).toBeNull()
  })
  it('prefers a port a workspace owns', () => {
    const external = { ...port({ port: 8080, pid: 20 }), kind: 'external' } as WorkspacePort
    const owned = port({ port: 8080, pid: 21 })
    expect(findDevServerPort('http://localhost:8080/', [external, owned])?.pid).toBe(21)
  })
})

describe('serverKindLabel', () => {
  it('names common dev servers from the command line', () => {
    expect(serverKindLabel('node /repo/node_modules/.bin/../vite/bin/vite.js', 'node')).toBe('vite')
    expect(serverKindLabel('next-server (v15.1.0)', 'node')).toBe('next')
    expect(serverKindLabel('node /repo/node_modules/astro/astro.js dev', 'node')).toBe('astro')
    expect(serverKindLabel('python3 manage.py runserver', 'python3')).toBe('django')
    expect(serverKindLabel('python3 -m http.server 8000', 'python3')).toBe('python http')
    expect(serverKindLabel('node /repo/node_modules/next/dist/bin/next dev', 'node')).toBe('next')
    expect(serverKindLabel('node /work/next-gen/node_modules/vite/bin/vite.js', 'node')).toBe(
      'vite'
    )
  })
  it('falls back to the process name', () => {
    expect(serverKindLabel('node server.js', 'node')).toBe('node')
    expect(serverKindLabel(null, '/usr/bin/caddy')).toBe('caddy')
    expect(serverKindLabel(null, undefined)).toBe('server')
  })
})

describe('formatUptime', () => {
  it('stays short', () => {
    expect(formatUptime(40_000)).toBe('40s')
    expect(formatUptime(12 * 60_000)).toBe('12m')
    expect(formatUptime(125 * 60_000)).toBe('2h 5m')
    expect(formatUptime(120 * 60_000)).toBe('2h')
    expect(formatUptime(3 * 86_400_000)).toBe('3d')
    expect(formatUptime(-5)).toBe('0s')
  })
})

describe('findTerminalTab', () => {
  it('finds the tab and its workspace', () => {
    expect(
      findTerminalTab(
        'pty-b',
        { t1: ['pty-a'], t2: ['pty-b'] },
        { 'wt-1': [{ id: 't1' }], 'wt-2': [{ id: 't2' }] }
      )
    ).toEqual({ worktreeId: 'wt-2', tabId: 't2' })
  })
  it('returns null when no tab holds the terminal', () => {
    expect(findTerminalTab('pty-x', { t1: ['pty-a'] }, { 'wt-1': [{ id: 't1' }] })).toBeNull()
  })
})

describe('loopbackAddressKey', () => {
  it('keys local pages with a port only', () => {
    expect(loopbackAddressKey('http://localhost:3000/a?b=1')).toBe('localhost:3000')
    expect(loopbackAddressKey('http://localhost/')).toBeNull()
    expect(loopbackAddressKey('https://example.com:3000/')).toBeNull()
  })
})
