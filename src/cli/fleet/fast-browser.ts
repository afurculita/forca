// Forca fork: the `orca-fast` client. Bun precompiles it to bytecode (build-fast-browser.mjs), so a
// browser command starts in about 20 ms instead of the full CLI's 150 ms. It runs the same handlers
// with the same checks as cli-main.ts; anything else runs the full CLI (ORCA_FULL_CLI_ENTRY).
import { runProcessSync } from '@orca/process-host'
import { RuntimeClient } from '../runtime/client'
import { adoptSessionToolCaller, tradeSessionToolToken } from '../runtime/session-tool-caller'
import { dropForeignTerminalHandle } from '../runtime/connection/runtime-source-fence'
import { reportCliError } from '../output/cli-error'
import { cliErrorExitCode } from '../output/cli-exit-code'
import { findCommandSpec } from '../arguments/args'
import { refuseConflictingSessionCallerFlags } from '../orchestration/identity/session-caller-flags'
import { resolveOrchestrationCliExecutable } from '../orchestration/recovery/orchestration-recovery-command'
import {
  closeAdmittedEnvironmentStore,
  // Renamed: a `use` name reads as a React hook to the linter.
  useInlineEnvironmentStoreForCli as selectInlineEnvironmentStore
} from '../../shared/remote-runtime/host-store/runtime-environment-store-execution'
import { runCliBatch } from './cli-batch'
import { enforceBrowseLock } from './browse/browse-lock'
import {
  FAST_BROWSER_HANDLERS,
  FAST_BROWSER_SPECS,
  getFastBrowserRoute,
  parseFastBrowserArgs
} from './fast-browser-route'

function runFullCli(argv: string[]): void {
  const runtime = process.env.ORCA_FULL_CLI_RUNTIME
  const entry = process.env.ORCA_FULL_CLI_ENTRY
  if (!runtime || !entry) {
    process.stderr.write('orca-fast needs ORCA_FULL_CLI_RUNTIME and ORCA_FULL_CLI_ENTRY.\n')
    process.exitCode = 1
    return
  }
  const result = runProcessSync({
    program: runtime,
    args: [entry, ...argv],
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: 'inherit',
    timeoutMs: null
  })
  process.exitCode = result.code ?? 1
}

async function runBrowserCommand(argv: string[], cwd: string): Promise<void> {
  const parsed = parseFastBrowserArgs(argv)
  const json = parsed.flags.has('json')
  try {
    await adoptSessionToolCaller(process.env, (token) =>
      tradeSessionToolToken(new RuntimeClient(undefined, undefined, null, null), token)
    )
    // An adopted caller can carry a remote host; the full CLI routes those.
    if (getFastBrowserRoute(argv) === 'full') {
      runFullCli(argv)
      return
    }
    if (process.env.ORCA_TERMINAL_HANDLE) {
      dropForeignTerminalHandle(process.env)
    }
    enforceBrowseLock(parsed.commandPath, parsed.flags)
    const spec = findCommandSpec(FAST_BROWSER_SPECS, parsed.commandPath)
    refuseConflictingSessionCallerFlags(spec, parsed.flags)
    const client = new RuntimeClient(
      undefined,
      undefined,
      null,
      null,
      resolveOrchestrationCliExecutable(),
      argv
    )
    // A retired path (`orca click`) runs its current command's handler.
    await FAST_BROWSER_HANDLERS[(spec?.path ?? parsed.commandPath).join(' ')]({
      flags: parsed.flags,
      client,
      cwd,
      json,
      rawArgs: argv
    })
  } catch (error) {
    const worktreeSelector = parsed.flags.get('worktree')
    const repoSelector = parsed.flags.get('repo')
    reportCliError(error, json, {
      commandPath: parsed.commandPath,
      ...(typeof worktreeSelector === 'string' ? { worktreeSelector } : {}),
      ...(typeof repoSelector === 'string' ? { repoSelector } : {}),
      remoteServerSelected: false,
      conciseOrchestration: false
    })
    process.exitCode = cliErrorExitCode(error, parsed.commandPath)
  }
}

export async function runFastBrowser(argv: string[], cwd: string): Promise<void> {
  const route = getFastBrowserRoute(argv)
  if (route === 'full') {
    runFullCli(argv)
  } else if (route === 'batch') {
    await runCliBatch(argv.slice(1), (command) => runFastBrowser(command, cwd))
  } else {
    await runBrowserCommand(argv, cwd)
  }
}

if (require.main === module) {
  const override = process.env.ORCA_CLI_CWD
  const cwd = override && override.length > 0 ? override : process.cwd()
  selectInlineEnvironmentStore()
  void runFastBrowser(process.argv.slice(2), cwd).finally(closeAdmittedEnvironmentStore)
}
