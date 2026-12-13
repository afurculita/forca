import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { normalizeAgentRulesConfig } from '../../../shared/fleet/agent-rules/agent-rules-config'
import type { RpcContext } from '../../runtime/rpc/core'
import { FLEET_AGENT_RULES_METHODS } from '../../runtime/rpc/methods/fleet/fleet-agent-rules'
import { agentRuleSetForCwd, mainCheckoutFolder } from './agent-rules-for-cwd'

let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'agent-rules-cwd-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

/** A main checkout with a .git folder, and a linked worktree elsewhere, as `git worktree add` lays them out. */
function repoWithWorktree(): { main: string; worktree: string } {
  const main = join(root, 'repo')
  const worktree = join(root, 'worktrees', 'feature')
  const gitDir = join(main, '.git', 'worktrees', 'feature')
  mkdirSync(gitDir, { recursive: true })
  mkdirSync(join(worktree, 'src'), { recursive: true })
  writeFileSync(join(gitDir, 'commondir'), '../..\n')
  writeFileSync(join(worktree, '.git'), `gitdir: ${gitDir}\n`)
  return { main, worktree }
}

describe('agent rules for a folder', () => {
  it('a worktree, and a folder inside it, meet the rules of its main checkout', async () => {
    const { main, worktree } = repoWithWorktree()
    const found = await mainCheckoutFolder(join(worktree, 'src'))
    expect(found).toBe(main)
    const config = normalizeAgentRulesConfig({
      all: { deny: ['Bash(rm:*)'] },
      projects: {
        r1: { path: main, allow: ['Edit'] },
        r2: { path: join(root, 'other'), deny: ['Read'] }
      }
    })
    expect(agentRuleSetForCwd(join(worktree, 'src'), config, found)).toEqual({
      all: { allow: [], ask: [], deny: ['Bash(rm:*)'] },
      project: { allow: ['Edit'], ask: [], deny: [] }
    })
  })

  it('a folder outside git, or no folder, meets only every project rules', async () => {
    const folder = join(root, 'notes')
    mkdirSync(folder)
    const config = normalizeAgentRulesConfig({
      projects: { r1: { path: join(root, 'repo'), deny: ['Read'] } }
    })
    expect(await mainCheckoutFolder(folder)).toBeNull()
    expect(agentRuleSetForCwd(folder, config, null).project).toBeNull()
    expect(agentRuleSetForCwd(null, config, null).project).toBeNull()
  })

  it('refuses an agent CLI that tries to change or import rules', async () => {
    const context = (caller: RpcContext['caller']): RpcContext =>
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the refusal comes before any runtime use.
      ({ caller }) as unknown as RpcContext
    const change = FLEET_AGENT_RULES_METHODS.find((method) => method.name === 'agentRules.change')
    const params = {
      scope: 'all' as const,
      list: 'allow' as const,
      action: 'add' as const,
      rule: 'Bash'
    }
    for (const caller of [
      { kind: 'local-cli' as const },
      { kind: 'paired-device' as const, deviceId: 'd', agent: true as const },
      undefined
    ]) {
      await expect(change?.handler(params, context(caller))).rejects.toThrow(
        /can't change the rules/
      )
    }
  })
})
