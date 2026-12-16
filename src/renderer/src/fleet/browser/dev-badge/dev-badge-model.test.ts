import { describe, expect, it } from 'vitest'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import {
  findDevServerPort,
  findTerminalTab,
  formatUptime,
  localAddressKey,
  otherServingWorkspace,
  prettyLaunchCommand,
  serverKindLabel
} from './dev-badge-model'

const owner = {
  worktreeId: 'wt-1',
  repoId: 'repo-1',
  displayName: 'feat-login',
  path: '/repo/feat-login',
  confidence: 'cwd' as const
}

function port(fields: { port: number; pid?: number; processName?: string }): WorkspacePort {
  return {
    id: `p-${fields.port}`,
    bindHost: '127.0.0.1',
    connectHost: 'localhost',
    protocol: 'http',
    kind: 'workspace',
    owner,
    ...fields
  }
}

describe('findDevServerPort', () => {
  const ports = [
    port({ port: 3000, pid: 10, processName: 'node' }),
    port({ port: 5173, pid: 11, processName: 'node' }),
    port({ port: 4000, pid: 12, processName: 'Electron' })
  ]
  it('matches a loopback page to its port', () => {
    expect(findDevServerPort('http://localhost:3000/login', ports)?.pid).toBe(10)
    expect(findDevServerPort('http://127.0.0.1:5173/', ports)?.pid).toBe(11)
  })
  it('matches .localhost names, and .local names only when they are this Mac', () => {
    expect(findDevServerPort('http://feat.app.localhost:3000/', ports)?.pid).toBe(10)
    expect(findDevServerPort('http://myapp.local:3000/', ports)).toBeNull()
    expect(findDevServerPort('http://myapp.local:3000/', ports, true)?.pid).toBe(10)
  })
  it('ignores pages that are not local, or are served by Forca itself', () => {
    expect(findDevServerPort('https://example.com:3000/', ports)).toBeNull()
    expect(findDevServerPort('http://localhost/', ports)).toBeNull()
    expect(findDevServerPort('http://localhost:4000/', ports)).toBeNull()
    expect(findDevServerPort('http://localhost:9999/', ports)).toBeNull()
  })
  it('prefers a port a workspace owns', () => {
    const external: WorkspacePort = {
      id: 'ext',
      bindHost: '0.0.0.0',
      connectHost: 'localhost',
      port: 8080,
      pid: 20,
      protocol: 'http',
      kind: 'external'
    }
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
  const tabs = { 'wt-1': [{ id: 't1' }], 'wt-2': [{ id: 't2' }] }
  it('finds the tab inside the terminal workspace', () => {
    expect(findTerminalTab('pty-b', 'wt-2', { t1: ['pty-a'], t2: ['pty-b'] }, tabs)).toEqual({
      worktreeId: 'wt-2',
      tabId: 't2'
    })
  })
  it('returns null when that workspace has no tab with the terminal', () => {
    expect(findTerminalTab('pty-b', 'wt-1', { t1: ['pty-a'], t2: ['pty-b'] }, tabs)).toBeNull()
    expect(findTerminalTab('pty-x', 'wt-1', { t1: ['pty-a'] }, tabs)).toBeNull()
  })
})

describe('localAddressKey', () => {
  it('keys local pages, with the default port when the URL has none', () => {
    expect(localAddressKey('http://localhost:3000/a?b=1')).toBe('localhost:3000')
    expect(localAddressKey('http://localhost/')).toBe('localhost:80')
    expect(localAddressKey('https://myapp.local/')).toBe('myapp.local:443')
    expect(localAddressKey('https://example.com:3000/')).toBeNull()
  })
})

describe('prettyLaunchCommand', () => {
  it('turns package runners back into what was typed', () => {
    expect(prettyLaunchCommand('node /opt/homebrew/bin/pnpm dev')).toBe('pnpm dev')
    expect(
      prettyLaunchCommand('node /opt/homebrew/lib/node_modules/npm/bin/npm-cli.js run dev')
    ).toBe('npm run dev')
    expect(prettyLaunchCommand('node /Users/me/.yarn/bin/yarn.js start')).toBe('yarn start')
  })
  it('names python and programs on PATH by their short name', () => {
    expect(
      prettyLaunchCommand(
        '/Library/Frameworks/Python.framework/Versions/3.12/Resources/Python.app/Contents/MacOS/Python -m http.server 8000'
      )
    ).toBe('python3 -m http.server 8000')
    expect(prettyLaunchCommand('/usr/bin/python3 -m http.server 8000')).toBe(
      'python3 -m http.server 8000'
    )
    expect(prettyLaunchCommand('/opt/homebrew/bin/hugo server')).toBe('hugo server')
  })
  it('keeps paths that are not on PATH', () => {
    expect(prettyLaunchCommand('/repo/node_modules/.bin/vite')).toBe('/repo/node_modules/.bin/vite')
    expect(prettyLaunchCommand('./serve.sh')).toBe('./serve.sh')
  })
})

describe('otherServingWorkspace', () => {
  it('names the other workspace when it serves the page', () => {
    expect(otherServingWorkspace(port({ port: 3000 }), 'wt-2')).toEqual({
      worktreeId: 'wt-1',
      name: 'feat-login'
    })
  })
  it('stays quiet for the tab’s own workspace, no server, or a server no workspace owns', () => {
    expect(otherServingWorkspace(port({ port: 3000 }), 'wt-1')).toBeNull()
    expect(otherServingWorkspace(null, 'wt-1')).toBeNull()
    const external: WorkspacePort = {
      id: 'ext',
      bindHost: '0.0.0.0',
      connectHost: 'localhost',
      port: 8080,
      protocol: 'http',
      kind: 'external'
    }
    expect(otherServingWorkspace(external, 'wt-2')).toBeNull()
  })
})
