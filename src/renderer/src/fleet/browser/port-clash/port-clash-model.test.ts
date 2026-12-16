import { describe, expect, it } from 'vitest'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { findPortHolder, nextFreePort } from './port-clash-model'

const base: Pick<WorkspacePort, 'bindHost' | 'connectHost' | 'protocol'> = {
  bindHost: '127.0.0.1',
  connectHost: '127.0.0.1',
  protocol: 'http'
}

function workspacePort(port: number, worktreeId: string, name: string): WorkspacePort {
  return {
    ...base,
    id: `w-${port}`,
    port,
    pid: 100 + port,
    processName: 'node',
    kind: 'workspace',
    owner: { worktreeId, repoId: 'r', displayName: name, path: `/x/${name}`, confidence: 'cwd' }
  }
}

function externalPort(port: number, processName?: string): WorkspacePort {
  return { ...base, id: `e-${port}`, port, kind: 'external', processName }
}

describe('nextFreePort', () => {
  it('skips ports the scan lists', () => {
    const ports = [workspacePort(3000, 'a', 'main'), externalPort(3001)]
    expect(nextFreePort(3000, ports)).toBe(3002)
  })

  it('is null at the top of the port range', () => {
    expect(nextFreePort(65_535, [])).toBeNull()
  })
})

describe('findPortHolder', () => {
  it('names the workspace whose server holds the port', () => {
    const holder = findPortHolder(3000, [workspacePort(3000, 'a', 'main')], 'b')
    expect(holder).toMatchObject({ kind: 'workspace', name: 'main', sameWorkspace: false })
  })

  it('says when an older server in the same workspace holds it', () => {
    const holder = findPortHolder(3000, [workspacePort(3000, 'b', 'feature')], 'b')
    expect(holder).toMatchObject({ kind: 'workspace', sameWorkspace: true })
  })

  it('prefers the workspace server over another listener on the same port', () => {
    const ports = [externalPort(3000, 'docker'), workspacePort(3000, 'a', 'main')]
    expect(findPortHolder(3000, ports, 'b').kind).toBe('workspace')
  })

  it('names other programs, or says it does not know', () => {
    expect(findPortHolder(5000, [externalPort(5000, 'ControlCenter')], 'b')).toMatchObject({
      kind: 'other',
      processName: 'ControlCenter'
    })
    expect(findPortHolder(5000, [], 'b')).toEqual({ kind: 'unknown' })
  })
})
