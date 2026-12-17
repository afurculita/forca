import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  browseClaudeArgs,
  browseWrapperScript,
  isSafePageId,
  readBrowseOutcome
} from './browse-agent'

const dir = mkdtempSync(path.join(tmpdir(), 'orca-browse-agent-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe.skipIf(process.platform === 'win32')('browse wrapper', () => {
  const cli = path.join(dir, "real orca's cli")
  writeFileSync(cli, '#!/bin/sh\necho "cli $ORCA_BROWSE_LOCK_PAGE $*"\n')
  chmodSync(cli, 0o755)
  const wrapper = path.join(dir, 'orca')
  writeFileSync(wrapper, browseWrapperScript('page-1', cli))
  chmodSync(wrapper, 0o755)

  it('passes page commands to the real CLI with the lock set', () => {
    const run = spawnSync(wrapper, ['click', '--element', 'e3'], {
      encoding: 'utf8',
      env: { ...process.env, ORCA_BROWSE_LOCK_PAGE: 'other' }
    })
    expect(run.stdout.trim()).toBe('cli page-1 click --element e3')
  })

  it('refuses everything else before the CLI starts', () => {
    const run = spawnSync(wrapper, ['terminal', 'send'], { encoding: 'utf8' })
    expect(run.status).toBe(2)
    expect(run.stdout).toBe('')
  })
})

describe('browse agent', () => {
  it('takes only page ids that are safe in a shell script', () => {
    expect(isSafePageId('14d10bba-bc31-45c0-bc6f-a6bafba92e0a')).toBe(true)
    expect(isSafePageId("x'; rm -rf ~")).toBe(false)
  })

  it('gives the agent one tool that may run only orca and printf', () => {
    const args = browseClaudeArgs('find it', { model: 'haiku', maxTurns: 5, maxBudgetUsd: 0.5 })
    expect(args.slice(0, 2)).toEqual(['-p', 'Goal: find it'])
    for (const pair of [
      ['--tools', 'Bash'],
      ['--permission-mode', 'dontAsk'],
      ['--setting-sources', ''],
      ['--model', 'haiku'],
      ['--max-turns', '5']
    ]) {
      expect(args[args.indexOf(pair[0]) + 1]).toBe(pair[1])
    }
    const allowed = args.indexOf('--allowedTools')
    expect(args.slice(allowed + 1, allowed + 3)).toEqual(['Bash(orca:*)', 'Bash(printf:*)'])
    expect(args).toContain('--strict-mcp-config')
  })

  it('reads the answer and its cost', () => {
    const stdout = `Warning: no stdin\n${JSON.stringify({
      subtype: 'success',
      is_error: false,
      result: ' aa: results for aa \n',
      num_turns: 4,
      total_cost_usd: 0.015,
      duration_ms: 12000,
      usage: {
        input_tokens: 10,
        cache_read_input_tokens: 10000,
        cache_creation_input_tokens: 4000,
        output_tokens: 500
      }
    })}`
    expect(readBrowseOutcome(stdout)).toEqual({
      answer: 'aa: results for aa',
      failed: false,
      turns: 4,
      costUsd: 0.015,
      tokensRead: 14010,
      outputTokens: 500,
      durationMs: 12000
    })
  })

  it('marks a run that hit its limit as failed', () => {
    const outcome = readBrowseOutcome(
      JSON.stringify({ subtype: 'error_max_turns', is_error: true })
    )
    expect(outcome?.failed).toBe(true)
    expect(readBrowseOutcome('not json')).toBeNull()
  })
})
