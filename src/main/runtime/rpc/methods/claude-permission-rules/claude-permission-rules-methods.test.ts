import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RpcContext } from '../../core'
import {
  ClaudePermissionRulesChange,
  ClaudePermissionRulesTarget
} from '../../../../../shared/rpc-contract/claude/claude-permission-rules-params'
import {
  CLAUDE_PERMISSION_RULES_CHANGE_METHOD as change,
  CLAUDE_PERMISSION_RULES_METHODS,
  CLAUDE_PERMISSION_RULES_READ_METHOD as read
} from './claude-permission-rules-methods'

const managed = vi.hoisted(() => ({ path: '' }))
vi.mock('../../../../claude/configuration/claude-managed-settings-file', () => ({
  claudeManagedSettingsFile: () => managed.path
}))

let root: string
let repos: Record<string, { id: string; path: string; executionHostId?: string }>

function context(): RpcContext {
  const runtime = {
    showRepo: async (selector: string) => {
      const repo = repos[selector]
      if (!repo) {
        throw new Error('repo_not_found')
      }
      return repo
    },
    parts: { host: { requireStore: () => undefined } }
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the methods read only showRepo and parts.host.requireStore.
  return { runtime } as unknown as RpcContext
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'claude-permission-rules-rpc-'))
  managed.path = join(root, 'managed-settings.json')
  vi.stubEnv('CLAUDE_CONFIG_DIR', join(root, 'user-claude'))
  repos = {
    local: { id: 'local', path: join(root, 'repo') },
    remote: { id: 'remote', path: '/srv/repo', executionHostId: 'ssh:box' }
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

describe('claudePermissionRules methods', () => {
  it('ask for workspace permission and are never shared', () => {
    expect(read.name).toBe('claudePermissionRules.read')
    expect(change.name).toBe('claudePermissionRules.change')
    for (const method of CLAUDE_PERMISSION_RULES_METHODS) {
      expect(method.permission).toBe('workspace')
      expect(method.share).toBe('not-shared')
    }
  })

  it('needs a repo for the project scopes', () => {
    expect(ClaudePermissionRulesTarget.safeParse({ scope: 'project' }).success).toBe(false)
    expect(ClaudePermissionRulesTarget.safeParse({ scope: 'user' }).success).toBe(true)
  })

  it("adds to the user's own settings.json and reads it back", async () => {
    const params = ClaudePermissionRulesChange.parse({
      scope: 'user',
      list: 'deny',
      action: 'add',
      rule: 'Read(./.env)'
    })
    expect(await change.handler(params, context())).toMatchObject({ ok: true })
    const path = join(root, 'user-claude', 'settings.json')
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({
      permissions: { deny: ['Read(./.env)'] }
    })
    const result = await read.handler(
      ClaudePermissionRulesTarget.parse({ scope: 'user' }),
      context()
    )
    expect(result.file?.rules.deny).toEqual(['Read(./.env)'])
    expect(result.managed).toBeNull()
  })

  it("writes the project's shared and personal files in its main checkout", async () => {
    for (const [scope, name] of [
      ['project', 'settings.json'],
      ['project-local', 'settings.local.json']
    ] as const) {
      const params = ClaudePermissionRulesChange.parse({
        scope,
        repo: 'local',
        list: 'allow',
        action: 'add',
        rule: 'Bash'
      })
      expect(await change.handler(params, context())).toMatchObject({ ok: true })
      expect(readFileSync(join(root, 'repo', '.claude', name), 'utf8')).toContain('"Bash"')
    }
  })

  it('refuses an SSH project, whose files live on the SSH machine', async () => {
    const target = ClaudePermissionRulesTarget.parse({ scope: 'project', repo: 'remote' })
    expect((await read.handler(target, context())).file).toBeNull()
    const params = ClaudePermissionRulesChange.parse({
      scope: 'project',
      repo: 'remote',
      list: 'allow',
      action: 'add',
      rule: 'Bash'
    })
    expect(await change.handler(params, context())).toEqual({
      ok: false,
      reason: 'unsupported-repo',
      file: null
    })
  })

  it('returns the managed rules read-only beside any scope', async () => {
    writeFileSync(managed.path, JSON.stringify({ permissions: { deny: ['WebFetch'] } }))
    const result = await read.handler(
      ClaudePermissionRulesTarget.parse({ scope: 'user' }),
      context()
    )
    expect(result.managed?.rules.deny).toEqual(['WebFetch'])
  })
})
