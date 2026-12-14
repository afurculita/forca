// Forca fork: which agent starts run inside the macOS sandbox, and how
// (fleet/plans/agent-rules-sandbox.md, phase 2). Chat agents are wrapped inside Forca's provider
// owner, so the owner itself (Forca's code) stays outside; terminals are wrapped inside login(1).
import { homedir, tmpdir } from 'node:os'
import { basename } from 'node:path'
import { agentSandboxPolicy } from '../../../shared/fleet/agent-sandbox/agent-sandbox-policy'
import { buildSeatbeltProfile } from '../../../shared/fleet/agent-sandbox/seatbelt-profile'
import {
  AGENT_SANDBOX_ENV,
  seatbeltLaunch,
  type SandboxedLaunch
} from '../../../shared/fleet/agent-sandbox/seatbelt-launch'
import {
  agentNetworkKindFromLaunch,
  agentNetworkProxyEnv
} from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import {
  agentSandboxSettingsNow,
  loadAgentSandboxSettings,
  takeAgentSandboxPass
} from './agent-sandbox-store'
import { agentNetworkProxyPortNow, ensureAgentNetworkProxy } from './agent-network-keeper'
import { registerAgentNetworkSession } from './agent-network-sessions'

type Env = Readonly<Record<string, string | undefined>>

const SESSION_ENV = 'ORCA_AGENT_SESSION_ID'
const LOGIN_PATH = '/usr/bin/login'
// The supervised owner's argv: 5 options, `--`, then the agent's command and args.
const OWNER_COMMAND_INDEX = 6

// Warm the switch as soon as a launcher loads this, so the first start already reads it. Every
// process that starts agents also keeps the website filter up (see agent-network-keeper.ts).
void loadAgentSandboxSettings().catch(() => undefined)
void ensureAgentNetworkProxy().catch(() => undefined)

/** Codex runs its own sandbox, and Seatbelt can't nest. */
export function isCodexLaunch(command: string, args: readonly string[]): boolean {
  return [command, ...args.slice(0, 2)].some((part) => {
    const name = basename(part).toLowerCase()
    return (
      /^codex(\.(js|mjs|cjs|exe))?$/.test(name) ||
      /^codex-[a-z0-9_-]+$/.test(name) ||
      part.includes('/@openai/codex/')
    )
  })
}

/** True when this host sandboxes agents now (macOS only, the setting on). */
export function agentSandboxActive(): boolean {
  return process.platform === 'darwin' && agentSandboxSettingsNow().enabled
}

type LaunchPlace = { cwd: string | null; agent: string | null }

function wrap(
  file: string,
  args: readonly string[],
  env: Env,
  place: LaunchPlace
): SandboxedLaunch {
  const sessionId = env[SESSION_ENV]?.trim() || null
  const limitNetwork = agentSandboxSettingsNow().limitNetwork
  const policy = agentSandboxPolicy({
    home: env.HOME?.trim() || homedir(),
    tmpDir: env.TMPDIR?.trim() || tmpdir(),
    userDataPath: env.ORCA_USER_DATA_PATH?.trim() || process.env.ORCA_USER_DATA_PATH || null,
    env,
    sessionId,
    limitNetwork
  })
  if (!limitNetwork) {
    return seatbeltLaunch(buildSeatbeltProfile(policy), file, args)
  }
  const token = registerAgentNetworkSession({
    sessionId,
    cwd: place.cwd,
    agent: place.agent
  })
  const port = agentNetworkProxyPortNow()
  if (port === null) {
    void ensureAgentNetworkProxy().catch(() => undefined)
  }
  return seatbeltLaunch(buildSeatbeltProfile(policy), file, args, agentNetworkProxyEnv(token, port))
}

function shouldWrap(command: string, args: readonly string[], env: Env): boolean {
  if (!agentSandboxActive() || env[AGENT_SANDBOX_ENV] === '1' || isCodexLaunch(command, args)) {
    return false
  }
  // "Run outside the sandbox once": the chat's next start goes without it.
  return !takeAgentSandboxPass(env[SESSION_ENV]?.trim())
}

type OwnerSpec = {
  command: string
  args: string[]
  env: NodeJS.ProcessEnv
  cwd?: string
  supervised: boolean
}

/** A chat agent's spawn spec with the agent (not Forca's owner) inside the sandbox. */
export function sandboxProviderSpawnSpec<T extends OwnerSpec>(spec: T): T {
  if (!spec.supervised || spec.args[OWNER_COMMAND_INDEX - 1] !== '--') {
    return spec
  }
  const agentArgs = spec.args.slice(OWNER_COMMAND_INDEX + 1)
  if (!shouldWrap(spec.command, agentArgs, spec.env)) {
    return spec
  }
  const launch = wrap(spec.command, agentArgs, spec.env, {
    cwd: spec.cwd ?? null,
    agent: agentNetworkKindFromLaunch(spec.command, agentArgs)
  })
  return {
    ...spec,
    command: launch.file,
    args: [...spec.args.slice(0, OWNER_COMMAND_INDEX), launch.file, ...launch.args]
  }
}

/** A terminal agent's shell inside the sandbox. A login(1) wrapper stays outermost so macOS
 *  privacy prompts keep naming the terminal; the sandbox wraps the command login runs. */
export function sandboxTerminalLaunch(
  launch: { file: string; args: string[] },
  agent: string | undefined,
  env: Env,
  cwd?: string
): { file: string; args: string[] } {
  if (!agent || agent === 'codex' || !shouldWrap(launch.file, launch.args, env)) {
    return launch
  }
  const place = { cwd: cwd ?? null, agent }
  if (launch.file === LOGIN_PATH) {
    // login -flpq <user> <program> <args…>
    const inner = wrap(launch.args[2] ?? '', launch.args.slice(3), env, place)
    return {
      file: LOGIN_PATH,
      args: [...launch.args.slice(0, 2), inner.file, ...inner.args]
    }
  }
  return wrap(launch.file, launch.args, env, place)
}

/** A shared server's folder when sandboxed: the chat's worktree, so each worktree gets its own
 *  server and the sandbox never makes a home folder writable. Null keeps the usual folder. */
export function sandboxedSharedServerCwd(cwd: string | undefined): string | null {
  return cwd && agentSandboxActive() ? cwd : null
}

/** Claude's own sandbox off when Forca's wraps it: Seatbelt can't nest. */
export function claudeForcaSandboxOptions(): { sandbox?: { enabled: false } } {
  return agentSandboxActive() ? { sandbox: { enabled: false } } : {}
}
