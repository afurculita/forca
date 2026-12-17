// Forca fork: `orca browse --page <id> <goal>` hands a browser goal to a lean Claude agent and
// prints only its answer. The calling agent spends one turn instead of one per browser step.
import { accessSync, constants, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { runProcess } from '@orca/process-host'
import {
  getOptionalNumberFlag,
  getOptionalPositiveIntegerFlag,
  getOptionalStringFlag,
  getRequiredStringFlag
} from '../../arguments/flags'
import type { CommandHandler } from '../../dispatch/dispatch'
import { resolveOrchestrationCliExecutable } from '../../orchestration/recovery/orchestration-recovery-command'
import { RuntimeClientError } from '../../runtime/connection/types'
import {
  browseClaudeArgs,
  browseWrapperScript,
  isSafePageId,
  readBrowseOutcome,
  type BrowseOutcome
} from './browse-agent'

const DEFAULT_MODEL = 'sonnet'
const DEFAULT_MAX_TURNS = 40
const DEFAULT_MAX_BUDGET_USD = 1
const RUN_TIMEOUT_MS = 15 * 60 * 1000

/** The CLI as an absolute path: a bare `orca` would find the wrapper itself on PATH. */
function resolveCliPath(env: NodeJS.ProcessEnv): string {
  const command = env.ORCA_CLI_COMMAND?.trim() || resolveOrchestrationCliExecutable(env)
  if (path.isAbsolute(command)) {
    return command
  }
  for (const dir of (env.PATH ?? '').split(path.delimiter)) {
    const candidate = path.join(dir, command)
    try {
      accessSync(candidate, constants.X_OK)
      return candidate
    } catch {
      // Not in this folder.
    }
  }
  throw new RuntimeClientError('browse_cli_missing', `Could not find \`${command}\` on PATH.`)
}

function formatStats(outcome: BrowseOutcome): string {
  const parts = [
    outcome.turns === null ? null : `${outcome.turns} turns`,
    outcome.tokensRead === null ? null : `${outcome.tokensRead.toLocaleString('en')} tokens`,
    outcome.costUsd === null ? null : `$${outcome.costUsd.toFixed(3)}`
  ]
  return parts.filter((part) => part !== null).join(', ')
}

async function runBrowseAgent(
  page: string,
  goal: string,
  options: { model: string; maxTurns: number; maxBudgetUsd: number }
): Promise<BrowseOutcome> {
  const cliPath = resolveCliPath(process.env)
  const workDir = mkdtempSync(path.join(tmpdir(), 'orca-browse-'))
  try {
    writeFileSync(path.join(workDir, 'orca'), browseWrapperScript(page, cliPath), { mode: 0o755 })
    const program = process.env.ORCA_BROWSE_CLAUDE?.trim() || 'claude'
    let result
    try {
      result = await runProcess({
        program,
        args: browseClaudeArgs(goal, options),
        cwd: workDir,
        env: { ...process.env, PATH: `${workDir}${path.delimiter}${process.env.PATH ?? ''}` },
        timeoutMs: RUN_TIMEOUT_MS
      })
    } catch (error) {
      throw new RuntimeClientError(
        'browse_agent_missing',
        `orca browse runs Claude Code (\`${program}\`), which did not start: ${String(error)}`
      )
    }
    const outcome = readBrowseOutcome(result.stdout)
    if (outcome === null) {
      const detail = (result.stderr || result.stdout).trim().split('\n').slice(-3).join(' ')
      throw new RuntimeClientError(
        'browse_agent_failed',
        `The browser agent gave no answer${result.timedOut ? ' (timed out)' : ''}: ${detail}`
      )
    }
    return outcome
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
}

export const FLEET_BROWSE_HANDLERS: Record<string, CommandHandler> = {
  browse: async ({ flags, json }) => {
    const page = getRequiredStringFlag(flags, 'page')
    if (!isSafePageId(page)) {
      throw new RuntimeClientError('invalid_argument', `Not a browser page id: ${page}`)
    }
    const goal = getRequiredStringFlag(flags, 'goal')
    const options = {
      model: getOptionalStringFlag(flags, 'model') ?? DEFAULT_MODEL,
      maxTurns: getOptionalPositiveIntegerFlag(flags, 'max-turns') ?? DEFAULT_MAX_TURNS,
      maxBudgetUsd: getOptionalNumberFlag(flags, 'max-budget-usd') ?? DEFAULT_MAX_BUDGET_USD
    }
    const outcome = await runBrowseAgent(page, goal, options)
    if (json) {
      console.log(JSON.stringify({ ok: !outcome.failed, result: { page, ...outcome } }, null, 2))
    } else {
      console.log(outcome.answer)
      process.stderr.write(`(orca browse: ${formatStats(outcome)})\n`)
    }
    if (outcome.failed) {
      process.exitCode = 1
    }
  }
}
