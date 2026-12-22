import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { syncClaudeProfileSettings } from '../claude-profile-settings'
import { mergeRuleList } from './claude-profile-permission-rules'
import { withBlockedClaudeTools as blocked } from './claude-profile-blocked-tools'

let dir = ''
let source = ''
let target = ''
let record = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'claude-profile-permission-rules-'))
  source = join(dir, 'default-settings.json')
  target = join(dir, 'account-settings.json')
  record = join(dir, 'settings-sync.json')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const write = (file: string, value: unknown): void => writeFileSync(file, JSON.stringify(value))
const read = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))
const sync = (): Promise<string> => syncClaudeProfileSettings(source, target, record)
const allow = (rules: unknown): { permissions: { allow: unknown } } => ({
  permissions: { allow: rules }
})

describe('syncing permission rules into a profile', () => {
  it('keeps a rule Claude saved in the profile when the default home adds one', async () => {
    write(source, allow(['Read']))
    await sync()
    write(target, allow(['Read', 'Bash(ls)']))
    write(source, allow(['Read', 'Edit']))
    expect(await sync()).toBe('synced')
    expect(read(target)).toEqual(blocked(allow(['Read', 'Edit', 'Bash(ls)'])))
  })

  it('removes a rule the default home removed and keeps profile-only rules', async () => {
    write(source, allow(['Read', 'Edit']))
    await sync()
    write(target, allow(['Read', 'Edit', 'Bash(ls)']))
    write(source, allow(['Edit']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Edit', 'Bash(ls)'])))
  })

  it('keeps a rule removed in the profile removed when the default home changes another', async () => {
    write(source, allow(['Read', 'Edit']))
    await sync()
    write(target, allow(['Edit']))
    write(source, allow(['Read', 'Edit', 'Write']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Edit', 'Write'])))
  })

  it('takes the default lists plus profile-only rules on the first sync', async () => {
    write(target, { model: 'haiku', ...allow(['Bash(ls)', 'Read']) })
    write(source, allow(['Read', 'Edit']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Read', 'Edit', 'Bash(ls)'])))
  })

  it('treats a record from before stored rules like a first sync', async () => {
    write(source, allow(['Read']))
    await sync()
    write(record, { permissions: 'old-digest' })
    write(target, allow(['Old', 'Bash(ls)']))
    write(source, allow(['Read', 'Edit']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Read', 'Edit', 'Old', 'Bash(ls)'])))
  })

  it('merges every rule list and lets the default home win other fields', async () => {
    write(source, { permissions: { deny: ['Bash(rm)'], defaultMode: 'default' } })
    await sync()
    write(target, {
      permissions: { deny: ['Bash(rm)', 'Bash(sudo)'], ask: ['Write'], defaultMode: 'plan' }
    })
    write(source, {
      permissions: { deny: ['Bash(rm)'], additionalDirectories: ['/tmp'], defaultMode: 'auto' }
    })
    await sync()
    expect(read(target)).toEqual(
      blocked({
        permissions: {
          deny: ['Bash(rm)', 'Bash(sudo)'],
          additionalDirectories: ['/tmp'],
          defaultMode: 'auto',
          ask: ['Write']
        }
      })
    )
  })

  it('drops duplicates and puts the default home’s order first', async () => {
    write(source, allow(['Read']))
    await sync()
    write(target, allow(['Bash(ls)', 'Bash(ls)', 'Read']))
    write(source, allow(['Edit', 'Read', 'Edit']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Edit', 'Read', 'Bash(ls)'])))
  })

  it('leaves the profile copy alone when the default home did not change permissions', async () => {
    write(source, { model: 'opus', ...allow(['Read']) })
    await sync()
    write(target, { model: 'opus', ...allow(['Bash(ls)', 'Read']) })
    write(source, { model: 'sonnet', ...allow(['Read']) })
    await sync()
    expect(read(target)).toEqual(blocked({ model: 'sonnet', ...allow(['Bash(ls)', 'Read']) }))
  })

  it('keeps profile-only rules when the default home drops its permissions', async () => {
    write(source, { model: 'opus', ...allow(['Read']) })
    await sync()
    write(target, { model: 'opus', ...allow(['Read', 'Bash(ls)']) })
    write(source, { model: 'opus' })
    await sync()
    expect(read(target)).toEqual(blocked({ model: 'opus', ...allow(['Bash(ls)']) }))
  })

  it('falls back to the default home’s value for a malformed list, without throwing', async () => {
    write(source, allow(['Read']))
    await sync()
    write(target, allow(['Read', 'Bash(ls)']))
    write(source, allow('Read'))
    await expect(sync()).resolves.toBeDefined()
    expect(read(target)).toEqual(blocked(allow('Read')))

    write(target, allow(['Read', 7]))
    write(source, allow(['Edit']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Edit'])))

    write(target, { permissions: ['Read'] })
    write(source, allow(['Write']))
    await sync()
    expect(read(target)).toEqual(blocked(allow(['Write'])))
  })

  it('stores the synced rules in the record and only digests for other keys', async () => {
    write(source, { env: { API_KEY: 'secret' }, ...allow(['Read', 'Read']) })
    await sync()
    const stored = readFileSync(record, 'utf8')
    expect(stored).not.toContain('secret')
    expect(JSON.parse(stored)).toMatchObject({ 'forca.permissionRules': { allow: ['Read'] } })
  })
})

describe('mergeRuleList', () => {
  it('adds, removes and keeps rules against the base', () => {
    expect(mergeRuleList(['a', 'c'], ['a', 'b', 'p'], ['a', 'b'])).toEqual(['a', 'c', 'p'])
  })

  it('keeps every profile rule without a base', () => {
    expect(mergeRuleList(['a'], ['b', 'a'], undefined)).toEqual(['a', 'b'])
  })
})
