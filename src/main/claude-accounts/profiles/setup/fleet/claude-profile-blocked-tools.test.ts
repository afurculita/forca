import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { syncClaudeProfileSettings } from '../claude-profile-settings'
import { withBlockedClaudeTools } from './claude-profile-blocked-tools'

const BLOCKED = [
  'Artifact',
  'ArtifactComments',
  'ArtifactData',
  'ArtifactCheck',
  'mcp__claude_ai_Claude_Docs'
]

describe('withBlockedClaudeTools', () => {
  it('adds the deny list when settings have no permissions', () => {
    expect(withBlockedClaudeTools({ model: 'opus' })).toEqual({
      model: 'opus',
      permissions: { deny: BLOCKED }
    })
  })

  it('keeps the user’s rules first and adds only missing tools', () => {
    expect(
      withBlockedClaudeTools({
        permissions: { allow: ['Read'], deny: ['Bash(rm)', 'ArtifactData'] }
      })
    ).toEqual({
      permissions: {
        allow: ['Read'],
        deny: [
          'Bash(rm)',
          'ArtifactData',
          'Artifact',
          'ArtifactComments',
          'ArtifactCheck',
          'mcp__claude_ai_Claude_Docs'
        ]
      }
    })
  })

  it('returns the same object when every tool is already denied', () => {
    const settings = { permissions: { deny: [...BLOCKED] } }
    expect(withBlockedClaudeTools(settings)).toBe(settings)
  })

  it('leaves malformed permissions or deny values alone', () => {
    const notObject = { permissions: ['Read'] }
    const notList = { permissions: { deny: 'Artifact' } }
    const mixed = { permissions: { deny: ['Read', 7] } }
    expect(withBlockedClaudeTools(notObject)).toBe(notObject)
    expect(withBlockedClaudeTools(notList)).toBe(notList)
    expect(withBlockedClaudeTools(mixed)).toBe(mixed)
  })
})

describe('profile sync', () => {
  let dir = ''
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'claude-profile-blocked-tools-'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('writes the deny list into a profile and puts back a removed rule', async () => {
    const source = join(dir, 'default-settings.json')
    const target = join(dir, 'account-settings.json')
    const record = join(dir, 'settings-sync.json')
    const read = (): unknown => JSON.parse(readFileSync(target, 'utf8'))
    writeFileSync(source, JSON.stringify({ model: 'opus' }))

    expect(await syncClaudeProfileSettings(source, target, record)).toBe('synced')
    expect(read()).toEqual({ model: 'opus', permissions: { deny: BLOCKED } })
    expect(await syncClaudeProfileSettings(source, target, record)).toBe('unchanged')

    writeFileSync(target, JSON.stringify({ model: 'opus', permissions: { deny: ['Artifact'] } }))
    expect(await syncClaudeProfileSettings(source, target, record)).toBe('synced')
    expect(read()).toEqual({ model: 'opus', permissions: { deny: BLOCKED } })
  })
})
