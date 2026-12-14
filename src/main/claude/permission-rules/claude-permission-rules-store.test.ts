import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  lstatSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  changeClaudePermissionRule,
  claudePermissionRulesPath,
  readClaudeManagedPermissionRules,
  readClaudePermissionRulesFile
} from './claude-permission-rules-store'

let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'claude-permission-rules-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('claudePermissionRulesPath', () => {
  it('names the user, shared project and personal project files', () => {
    expect(claudePermissionRulesPath('user', { userHome: '/home/u/.claude' })).toBe(
      join('/home/u/.claude', 'settings.json')
    )
    expect(claudePermissionRulesPath('project', { repoPath: '/repo' })).toBe(
      join('/repo', '.claude', 'settings.json')
    )
    expect(claudePermissionRulesPath('project-local', { repoPath: '/repo' })).toBe(
      join('/repo', '.claude', 'settings.local.json')
    )
  })

  it('needs a project folder for the project scopes', () => {
    expect(() => claudePermissionRulesPath('project')).toThrow()
  })
})

describe('changeClaudePermissionRule', () => {
  it('creates the .claude folder and the file on the first add', async () => {
    const path = claudePermissionRulesPath('project-local', { repoPath: root })
    const result = await changeClaudePermissionRule(path, {
      list: 'allow',
      action: 'add',
      rule: 'Bash(npm test:*)'
    })
    expect(result).toMatchObject({ ok: true, file: { rules: { allow: ['Bash(npm test:*)'] } } })
    expect(readFileSync(path, 'utf8')).toBe(
      `${JSON.stringify({ permissions: { allow: ['Bash(npm test:*)'] } }, null, 2)}\n`
    )
    expect((await readClaudePermissionRulesFile(path)).rules.allow).toEqual(['Bash(npm test:*)'])
  })

  it('keeps both of two changes made at once', async () => {
    const path = join(root, 'settings.json')
    await Promise.all([
      changeClaudePermissionRule(path, { list: 'allow', action: 'add', rule: 'Read' }),
      changeClaudePermissionRule(path, { list: 'deny', action: 'add', rule: 'WebFetch' })
    ])
    expect((await readClaudePermissionRulesFile(path)).rules).toMatchObject({
      allow: ['Read'],
      deny: ['WebFetch']
    })
  })

  it('never writes a file that does not parse', async () => {
    const path = join(root, 'settings.json')
    writeFileSync(path, '{ "model": ')
    const result = await changeClaudePermissionRule(path, {
      list: 'deny',
      action: 'add',
      rule: 'Bash'
    })
    expect(result).toMatchObject({ ok: false, reason: 'invalid-json' })
    expect(readFileSync(path, 'utf8')).toBe('{ "model": ')
    expect((await readClaudePermissionRulesFile(path)).status).toBe('invalid-json')
  })

  it('writes through a linked settings file and keeps the link', async () => {
    const real = join(root, 'dotfiles', 'settings.json')
    mkdirSync(join(root, 'dotfiles'))
    writeFileSync(real, '{"model":"opus"}\n')
    const link = join(root, 'settings.json')
    symlinkSync(real, link)
    expect(
      (await changeClaudePermissionRule(link, { list: 'ask', action: 'add', rule: 'Edit' })).ok
    ).toBe(true)
    expect(lstatSync(link).isSymbolicLink()).toBe(true)
    expect(JSON.parse(readFileSync(real, 'utf8'))).toEqual({
      model: 'opus',
      permissions: { ask: ['Edit'] }
    })
  })
})

describe('readClaudeManagedPermissionRules', () => {
  it('is null when there is no managed file', async () => {
    expect(await readClaudeManagedPermissionRules(join(root, 'managed-settings.json'))).toBeNull()
  })

  it('reads the managed rules when the file exists', async () => {
    const path = join(root, 'managed-settings.json')
    writeFileSync(path, JSON.stringify({ permissions: { deny: ['WebFetch'] } }))
    expect((await readClaudeManagedPermissionRules(path))?.rules.deny).toEqual(['WebFetch'])
  })
})
