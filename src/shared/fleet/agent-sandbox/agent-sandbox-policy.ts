// Forca fork: what a sandboxed agent may read and write (fleet/plans/agent-rules-sandbox.md, phase 2).
// Pure: the caller passes the paths it knows; the worktree and its git folders are found at launch.
import { posix } from 'node:path'

/** Network rules: `open`, or only through Forca's website filter (phase 2, step 5). */
export type AgentSandboxNetwork = { kind: 'open' } | { kind: 'proxy' }

export type AgentSandboxPolicy = {
  /** Ends every denial message, so `log stream` finds this session's denials. */
  tag: string
  /** The home folder; shell and tool dotfiles in it stay read-only. */
  home: string
  /** Folders the agent may write, besides the worktree and its git folders. */
  writableRoots: string[]
  /** Anchored regexes the agent may write (a file and its siblings, like `~/.claude.json.backup`). */
  writableRegexes: string[]
  /** Files that stay read-only even inside a writable folder. */
  protectedFiles: string[]
  /** Folders and files the agent may not read at all. */
  deniedReads: string[]
  network: AgentSandboxNetwork
}

export type AgentSandboxInputs = {
  home: string
  tmpDir: string
  /** Forca's data folder on this host; null when the launch doesn't know it. */
  userDataPath: string | null
  /** The agent's environment; its config homes become writable. */
  env: Readonly<Record<string, string | undefined>>
  /** The chat this agent serves, for its denials; null for a terminal. */
  sessionId: string | null
  /** "Limit websites": the agent reaches the internet only through Forca's proxy. */
  limitNetwork?: boolean
}

// Agents keep their own state here; each must stay writable or the agent breaks.
const HOME_AGENT_DIRS = [
  '.claude',
  '.gemini',
  '.config/opencode',
  '.local/share/opencode',
  '.local/state/opencode',
  '.config/goose',
  '.local/share/goose',
  '.local/state/goose',
  '.config/amp',
  '.local/share/amp',
  '.amp',
  '.pi',
  '.factory',
  '.cursor',
  '.copilot',
  '.qwen',
  '.kimi'
]

const HOME_CACHE_DIRS = [
  '.cache',
  '.npm',
  '.pnpm-store',
  '.bun/install/cache',
  '.yarn',
  'Library/Caches',
  'Library/pnpm'
]

const USER_DATA_AGENT_DIRS = [
  'chat-scratch',
  'agent-session-attachments',
  'antigravity-chat',
  'antigravity-agy-chat'
]

// Env vars that hold an agent's own config home (CLAUDE_CONFIG_DIR is a profile under user data).
const AGENT_HOME_ENV = [
  'CLAUDE_CONFIG_DIR',
  'GEMINI_HOME',
  'GEMINI_CLI_HOME',
  'OPENCODE_CONFIG_DIR',
  'ORCA_CHAT_SCRATCH_DIR'
]
const XDG_HOME_ENV = ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME']

const DENIED_HOME_READS = [
  '.ssh',
  '.aws',
  '.gnupg',
  '.orca/bot-tool-credentials',
  // The website filter's session tokens: one agent must not borrow another's list.
  '.orca/fleet-agent-network',
  'Library/Cookies',
  'Library/Safari',
  'Library/Application Support/Google/Chrome',
  'Library/Application Support/Chromium',
  'Library/Application Support/BraveSoftware',
  'Library/Application Support/Microsoft Edge',
  'Library/Application Support/Arc',
  'Library/Application Support/Vivaldi',
  'Library/Application Support/com.operasoftware.Opera',
  'Library/Application Support/Firefox'
]

// Forca's own secrets and its browser's profile.
const DENIED_USER_DATA_READS = [
  'orca-e2ee-keypair.json',
  'agent-session-authority.key',
  'mcp-server-set-key.sealed',
  'remote-runtime-e2ee-v2-hosts.json',
  'codex-accounts',
  'Cookies',
  'Local Storage',
  'Partitions'
]

/** macOS links these to /private; Seatbelt matches the real path. */
export function sandboxRealPath(path: string): string {
  const normalized = posix.normalize(path).replace(/(.)\/+$/, '$1')
  for (const alias of ['/tmp', '/var', '/etc']) {
    if (normalized === alias || normalized.startsWith(`${alias}/`)) {
      return `/private${normalized}`
    }
  }
  return normalized
}

/** A tag safe inside the profile's string and a log predicate. */
export function agentSandboxTag(sessionId: string | null): string {
  const id = (sessionId ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80)
  return `FORCA_SBX_${id || 'terminal'}`
}

/** The session id a denial tag names, or null for a terminal's or another app's tag. */
export function sessionIdFromAgentSandboxTag(tag: string): string | null {
  const match = /^FORCA_SBX_([A-Za-z0-9_-]+)$/.exec(tag)
  return match && match[1] !== 'terminal' ? match[1] : null
}

/** A path as an anchored Seatbelt regex prefix; null when it can't be written safely. */
export function seatbeltRegexPrefix(path: string): string | null {
  if (/["\n\r\\]/.test(path)) {
    return null
  }
  return `^${path.replace(/[.*+?^${}()|[\]]/g, '\\$&')}`
}

const isAbsolutePath = (value: string | undefined): value is string =>
  typeof value === 'string' && value.startsWith('/') && !value.includes('\0')

const inside = (path: string, folder: string): boolean => path.startsWith(`${folder}/`)

function unique(paths: string[]): string[] {
  return [...new Set(paths.map(sandboxRealPath))].sort()
}

/** The policy for one agent launch. */
export function agentSandboxPolicy(inputs: AgentSandboxInputs): AgentSandboxPolicy {
  const home = sandboxRealPath(inputs.home)
  const rawUserData = inputs.userDataPath ?? undefined
  const userData = isAbsolutePath(rawUserData) ? sandboxRealPath(rawUserData) : null
  const tmp = sandboxRealPath(inputs.tmpDir)
  // TMPDIR is /private/var/folders/<a>/<b>/T; its parent also holds the per-user cache (C).
  const tmpRoots = ['/private/tmp', '/private/var/tmp', tmp]
  if (tmp.startsWith('/private/var/folders/') && posix.basename(tmp) === 'T') {
    tmpRoots.push(posix.dirname(tmp))
  }
  const writable = [
    ...tmpRoots,
    ...HOME_AGENT_DIRS.map((dir) => posix.join(home, dir)),
    ...HOME_CACHE_DIRS.map((dir) => posix.join(home, dir)),
    ...(userData ? USER_DATA_AGENT_DIRS.map((dir) => posix.join(userData, dir)) : [])
  ]
  const protectedFiles: string[] = []
  for (const key of AGENT_HOME_ENV) {
    const value = inputs.env[key]?.trim()
    // An agent home is never the home folder or the data folder itself.
    if (
      isAbsolutePath(value) &&
      sandboxRealPath(value) !== home &&
      sandboxRealPath(value) !== '/'
    ) {
      writable.push(value)
      if (key === 'CLAUDE_CONFIG_DIR') {
        protectedFiles.push(posix.join(value, 'settings.json'))
      }
    }
  }
  for (const key of XDG_HOME_ENV) {
    const value = inputs.env[key]?.trim()
    const real = isAbsolutePath(value) ? sandboxRealPath(value) : null
    if (real && ((userData && inside(real, userData)) || tmpRoots.some((t) => inside(real, t)))) {
      writable.push(real)
    }
  }
  const claudeJson = seatbeltRegexPrefix(posix.join(home, '.claude.json'))
  return {
    tag: agentSandboxTag(inputs.sessionId),
    home,
    writableRoots: unique(writable),
    writableRegexes: claudeJson ? [claudeJson] : [],
    protectedFiles: unique([posix.join(home, '.claude', 'settings.json'), ...protectedFiles]),
    deniedReads: unique([
      ...DENIED_HOME_READS.map((dir) => posix.join(home, dir)),
      ...(userData ? DENIED_USER_DATA_READS.map((name) => posix.join(userData, name)) : [])
    ]),
    network: inputs.limitNetwork ? { kind: 'proxy' } : { kind: 'open' }
  }
}
