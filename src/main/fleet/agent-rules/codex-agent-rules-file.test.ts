import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CODEX_AGENT_RULES_FILE } from '../../../shared/fleet/agent-rules/codex-forbidden-rules'
import { changeAgentRules } from './agent-rules-store'
import { writeCodexAgentRulesFile } from './codex-agent-rules-file'

const store = vi.hoisted(() => ({ path: '' }))
vi.mock('node:os', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  homedir: () => store.path
}))

let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'codex-agent-rules-'))
  store.path = join(root, 'user')
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('Codex agent rules file', () => {
  it('follows the deny list into every launched Codex home, and goes when it empties', async () => {
    const home = join(root, 'codex-home')
    mkdirSync(home)
    const file = join(home, 'rules', CODEX_AGENT_RULES_FILE)
    writeCodexAgentRulesFile(home)
    expect(existsSync(file)).toBe(false)
    const deny = (action: 'add' | 'remove') =>
      changeAgentRules({ project: null, list: 'deny', action, rule: 'Bash(rm -rf:*)' })
    await deny('add')
    expect(readFileSync(file, 'utf8')).toContain('pattern = ["rm", "-rf"]')
    await deny('remove')
    expect(existsSync(file)).toBe(false)
  })

  it('never creates a home this host cannot see', () => {
    const missing = join(root, 'wsl', '.codex')
    writeCodexAgentRulesFile(missing)
    expect(existsSync(missing)).toBe(false)
  })
})
