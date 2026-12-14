// Forca fork: one macOS Seatbelt profile per agent launch (fleet/plans/agent-rules-sandbox.md, phase 2).
// Pure. Paths travel as `-D` parameters, never pasted into the profile (as Codex does), so a folder
// name can't change the rules. See NOTICE here for the ported parts.
import type { AgentSandboxPolicy } from './agent-sandbox-policy'
import {
  SEATBELT_DEVICE_POLICY,
  SEATBELT_HARDENING_POLICY,
  SEATBELT_MACH_POLICY,
  SEATBELT_PROCESS_POLICY,
  SEATBELT_SYSTEM_POLICY
} from './seatbelt-base-policy'

/** Parameters the launch finds itself from the agent's folder (see seatbelt-launch.ts). */
export const SEATBELT_LAUNCH_PARAMS = [
  'WORKTREE_ROOT',
  'GIT_DIR',
  'GIT_COMMON_DIR',
  'GIT_POINTER',
  'GIT_HOOKS',
  'GIT_CONFIG',
  'GIT_WORKTREE_CONFIG'
] as const

export type SeatbeltProfile = {
  text: string
  /** `-D` parameters known before launch, in order. */
  params: [string, string][]
}

// Files that run code or change tools the next time anything starts (sandbox-runtime's list).
const PROTECTED_FILE_NAMES =
  'gitconfig|gitmodules|bashrc|bash_profile|bash_login|zshrc|zshenv|zprofile|zlogin|profile|ripgreprc|mcp\\.json'
const PROTECTED_DIR_NAMES = '\\.vscode|\\.idea|\\.claude/commands|\\.claude/agents'
const PROTECTED_CLAUDE_SETTINGS = '/\\.claude/settings(\\.local)?\\.json$'

function paramFilters(kind: 'subpath' | 'literal', keys: string[]): string[] {
  return keys.map((key) => `  (${kind} (param "${key}"))`)
}

/** Denials carry the tag so `log stream` can tell whose they are. */
function rule(head: string, tag: string | null, filters: string[]): string {
  const message = tag === null ? '' : ` (with message "${tag}")`
  return filters.length === 0 ? '' : `(${head}${message}\n${filters.join('\n')})`
}

// Ported from sandbox-runtime (see NOTICE). Outbound TCP may only reach this Mac: Forca's proxy
// and local servers (Forca's agent hooks and tool relay listen on 127.0.0.1). Binding stays open
// so dev servers that listen on `::` start; Unix sockets stay open for local tools.
const PROXY_NETWORK_POLICY = `; Network: the internet only through Forca's website filter.
(allow network-bind (local ip "*:*"))
(allow network-inbound (local ip "*:*"))
(allow network-outbound (remote ip "localhost:*"))
(allow system-socket (socket-domain AF_UNIX))
(allow network-bind (local unix-socket (path-regex #"^/")))
(allow network-outbound (remote unix-socket (path-regex #"^/")))`

function networkPolicy(policy: AgentSandboxPolicy): string {
  switch (policy.network.kind) {
    case 'open':
      return '; Network: open; "Limit websites" is off.\n(allow network*)'
    case 'proxy':
      return PROXY_NETWORK_POLICY
  }
}

export function buildSeatbeltProfile(policy: AgentSandboxPolicy): SeatbeltProfile {
  const { tag } = policy
  const params: [string, string][] = []
  const keyed = (prefix: string, paths: string[]): string[] =>
    paths.map((path, index) => {
      const key = `${prefix}_${index}`
      params.push([key, path])
      return key
    })
  const denyReads = keyed('DENY_READ', policy.deniedReads)
  const writable = keyed('WRITABLE_ROOT', policy.writableRoots)
  const protectedFiles = keyed('PROTECTED_FILE', policy.protectedFiles)
  params.push(['HOME_ROOT', policy.home])
  const inWorktreeOrHome =
    '(require-any (subpath (param "WORKTREE_ROOT")) (subpath (param "HOME_ROOT")))'
  const sections = [
    '(version 1)',
    `(deny default (with message "${tag}"))`,
    SEATBELT_PROCESS_POLICY,
    SEATBELT_SYSTEM_POLICY,
    SEATBELT_MACH_POLICY,
    SEATBELT_DEVICE_POLICY,
    networkPolicy(policy),
    '; Read: the whole disk except denied paths.\n(allow file-read*)',
    rule('deny file-read*', tag, paramFilters('subpath', denyReads)),
    "; Write: the worktree, its git folders, temp and the agent's own folders.",
    rule('allow file-write*', null, [
      ...paramFilters('subpath', ['WORKTREE_ROOT', 'GIT_DIR', 'GIT_COMMON_DIR', ...writable]),
      ...policy.writableRegexes.map((regex) => `  (regex #"${regex}")`)
    ]),
    '; Never written, even inside a writable folder.',
    rule('deny file-write*', tag, [
      ...paramFilters('literal', [
        'GIT_POINTER',
        'GIT_CONFIG',
        'GIT_WORKTREE_CONFIG',
        ...protectedFiles
      ]),
      ...paramFilters('subpath', ['GIT_HOOKS']),
      '  (require-all (subpath (param "WORKTREE_ROOT")) (regex #"/\\.git/(hooks(/|$)|config$)"))',
      `  (require-all ${inWorktreeOrHome} (regex #"/\\.(${PROTECTED_FILE_NAMES})$"))`,
      `  (require-all ${inWorktreeOrHome} (regex #"/(${PROTECTED_DIR_NAMES})(/|$)"))`,
      `  (regex #"${PROTECTED_CLAUDE_SETTINGS}")`
    ]),
    '; A rename would move protected folders away from their rules.',
    rule('deny file-write-unlink', tag, [
      ...paramFilters('literal', ['WORKTREE_ROOT', 'GIT_DIR', 'GIT_COMMON_DIR', 'GIT_HOOKS']),
      ...paramFilters('subpath', denyReads)
    ]),
    SEATBELT_HARDENING_POLICY
  ]
  return { text: `${sections.filter(Boolean).join('\n')}\n`, params }
}
