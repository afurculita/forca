import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import type { HandlerContext } from '../../dispatch/dispatch'
import type { RuntimeClient } from '../../runtime/client'
import { FLEET_BROWSE_HANDLERS } from './browse-command'

// browse starts no RPC, so its context needs no client.
function context(flags: Map<string, string | boolean>): HandlerContext {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the browse handler never reads client.
  return { flags, json: false, cwd: dir, rawArgs: [], client: {} as RuntimeClient }
}

const dir = mkdtempSync(path.join(tmpdir(), 'orca-browse-command-'))
const savedEnv = { ...process.env }
afterAll(() => rmSync(dir, { recursive: true, force: true }))
afterEach(() => {
  process.env = { ...savedEnv }
  process.exitCode = undefined
  vi.restoreAllMocks()
})

// A fake `claude` that runs one command through the wrapper and reports what it saw.
function fakeClaude(): string {
  const program = path.join(dir, 'claude')
  writeFileSync(
    program,
    `#!/bin/sh
seen=$(orca click --element e1)
printf '{"subtype":"success","is_error":false,"result":"%s","num_turns":2,"total_cost_usd":0.01,"usage":{"input_tokens":5,"cache_read_input_tokens":3000,"cache_creation_input_tokens":2000,"output_tokens":40}}' "$seen"
`
  )
  chmodSync(program, 0o755)
  return program
}

function fakeCli(): string {
  const cli = path.join(dir, 'orca-cli')
  writeFileSync(cli, '#!/bin/sh\necho "page=$ORCA_BROWSE_LOCK_PAGE args=$*"\n')
  chmodSync(cli, 0o755)
  return cli
}

describe.skipIf(process.platform === 'win32')('orca browse', () => {
  it('runs the agent with a locked orca and prints only its answer', async () => {
    process.env.ORCA_BROWSE_CLAUDE = fakeClaude()
    process.env.ORCA_CLI_COMMAND = fakeCli()
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
    const flags = new Map<string, string | boolean>([
      ['page', 'page-1'],
      ['goal', 'click the first thing']
    ])
    await FLEET_BROWSE_HANDLERS.browse(context(flags))
    expect(log).toHaveBeenCalledWith('page=page-1 args=click --element e1')
    expect(String(stderr.mock.calls[0]?.[0])).toContain('2 turns, 5,005 tokens, $0.010')
    expect(process.exitCode).toBeUndefined()
  })

  it('refuses a page id that is not one', async () => {
    const flags = new Map<string, string | boolean>([
      ['page', 'x; rm'],
      ['goal', 'g']
    ])
    await expect(FLEET_BROWSE_HANDLERS.browse(context(flags))).rejects.toThrow(
      /Not a browser page id/
    )
  })
})
