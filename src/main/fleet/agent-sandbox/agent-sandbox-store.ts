// Forca fork: the agent sandbox switch and one-time passes this host keeps
// (fleet/plans/agent-rules-sandbox.md, phase 2). In ~/.orca like the agent rules, so the app and
// the terminal daemon (which starts most chat agents) read the same file. Launches can't wait, so
// they read it from memory; a watch and a short recheck keep that copy fresh.
import { watch, type FSWatcher } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { writeFileAtomic } from '../trackers/atomic-write'
import { normalizeSitePattern } from '../../../shared/fleet/agent-sandbox/agent-network-sites'

/** A project's own websites; `path` is its main folder, so a worktree's agents find them. */
export type AgentNetworkProjectSites = { path: string; sites: string[] }

export type AgentSandboxSettings = {
  enabled: boolean
  /** Chats whose next agent start runs outside the sandbox once, by session id, until a time. */
  passes: Record<string, number>
  /** "Limit websites": sandboxed agents reach only listed sites, through Forca's proxy. */
  limitNetwork: boolean
  /** Websites every project's agents may reach, besides the defaults. */
  sites: string[]
  /** Each project's websites, by repo id. */
  projectSites: Record<string, AgentNetworkProjectSites>
}

export const agentSandboxSettingsPath = (): string =>
  join(homedir(), '.orca', 'fleet-agent-sandbox.json')

const RECHECK_MS = 1_000
/** A pass nobody used expires, so an old click never unsandboxes a later start. */
export const AGENT_SANDBOX_PASS_MS = 10 * 60_000

const OFF: AgentSandboxSettings = {
  enabled: false,
  passes: {},
  limitNetwork: false,
  sites: [],
  projectSites: {}
}

function siteList(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const sites = new Set<string>()
  for (const entry of raw) {
    const site = typeof entry === 'string' ? normalizeSitePattern(entry) : null
    if (site?.ok) {
      sites.add(site.site)
    }
  }
  return [...sites]
}

function projectSiteLists(raw: unknown): Record<string, AgentNetworkProjectSites> {
  const projects: Record<string, AgentNetworkProjectSites> = {}
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return projects
  }
  for (const [repo, value] of Object.entries(raw)) {
    if (typeof value !== 'object' || value === null || !('path' in value)) {
      continue
    }
    const path = value.path
    const sites = siteList('sites' in value ? value.sites : [])
    if (typeof path === 'string' && path.startsWith('/') && sites.length > 0) {
      projects[repo] = { path, sites }
    }
  }
  return projects
}

let cached: {
  stamp: string
  checkedAt: number
  settings: AgentSandboxSettings
} | null = null
let loading: Promise<AgentSandboxSettings> | null = null
let queue: Promise<unknown> = Promise.resolve()
let watcher: FSWatcher | null = null
const listeners = new Set<(settings: AgentSandboxSettings) => void>()

export function normalizeAgentSandboxSettings(
  raw: unknown,
  now = Date.now()
): AgentSandboxSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return OFF
  }
  const source = Object.fromEntries(Object.entries(raw))
  const passes: Record<string, number> = {}
  const rawPasses = source.passes
  if (typeof rawPasses === 'object' && rawPasses !== null && !Array.isArray(rawPasses)) {
    for (const [id, until] of Object.entries(rawPasses)) {
      if (typeof until === 'number' && until > now) {
        passes[id] = until
      }
    }
  }
  return {
    enabled: source.enabled === true,
    passes,
    limitNetwork: source.limitNetwork === true,
    sites: siteList(source.sites),
    projectSites: projectSiteLists(source.projectSites)
  }
}

async function stampOf(path: string): Promise<string> {
  try {
    const info = await stat(path)
    return `${info.mtimeMs}:${info.size}`
  } catch {
    return 'absent'
  }
}

async function refresh(): Promise<AgentSandboxSettings> {
  const path = agentSandboxSettingsPath()
  const stamp = await stampOf(path)
  let settings = cached?.stamp === stamp ? cached.settings : OFF
  if (cached?.stamp !== stamp && stamp !== 'absent') {
    try {
      settings = normalizeAgentSandboxSettings(JSON.parse(await readFile(path, 'utf8')))
    } catch (error) {
      console.warn('[agent-sandbox] could not read the sandbox settings', error)
    }
  }
  const changed = cached !== null && cached.settings !== settings
  cached = { stamp, checkedAt: Date.now(), settings }
  if (changed) {
    for (const listener of listeners) {
      listener(settings)
    }
  }
  return settings
}

/** Calls `listener` each time the saved settings change (the file watch or a save here). */
export function onAgentSandboxSettingsChange(
  listener: (settings: AgentSandboxSettings) => void
): () => void {
  listeners.add(listener)
  void loadAgentSandboxSettings().catch(() => undefined)
  return () => listeners.delete(listener)
}

function watchSettings(): void {
  if (watcher) {
    return
  }
  const path = agentSandboxSettingsPath()
  try {
    watcher = watch(dirname(path), { persistent: false }, (_event, name) => {
      if (name === null || name.toString() === basename(path)) {
        void loadAgentSandboxSettings(true)
      }
    })
    watcher.on('error', () => {
      watcher?.close()
      watcher = null
    })
  } catch {
    // No ~/.orca yet: the recheck on each read still finds the file once it exists.
  }
}

export function loadAgentSandboxSettings(fresh = false): Promise<AgentSandboxSettings> {
  watchSettings()
  if (!fresh && cached && Date.now() - cached.checkedAt < RECHECK_MS) {
    return Promise.resolve(cached.settings)
  }
  if (!fresh && loading) {
    return loading
  }
  const run = refresh().finally(() => {
    if (loading === run) {
      loading = null
    }
  })
  loading = run
  return run
}

/** The settings from memory, for a launch that can't wait; starts a read when they are stale. */
export function agentSandboxSettingsNow(): AgentSandboxSettings {
  void loadAgentSandboxSettings().catch(() => undefined)
  return cached?.settings ?? OFF
}

function update(
  change: (settings: AgentSandboxSettings) => AgentSandboxSettings
): Promise<AgentSandboxSettings> {
  const run = queue.then(async () => {
    const next = change(await loadAgentSandboxSettings(true))
    await writeFileAtomic(agentSandboxSettingsPath(), `${JSON.stringify(next, null, 2)}\n`)
    return loadAgentSandboxSettings(true)
  })
  queue = run.catch(() => undefined)
  return run
}

export function setAgentSandboxEnabled(enabled: boolean): Promise<AgentSandboxSettings> {
  return update((settings) => ({ ...settings, enabled }))
}

export function setAgentNetworkLimit(limitNetwork: boolean): Promise<AgentSandboxSettings> {
  return update((settings) => ({ ...settings, limitNetwork }))
}

export type AgentNetworkSiteChange = {
  /** The project, or null for every project. */
  project: { repo: string; path: string } | null
  action: 'add' | 'remove'
  site: string
}

export type AgentNetworkSiteChangeResult =
  | { ok: true; sites: string[] }
  | {
      ok: false
      reason: 'invalid-site' | 'duplicate' | 'not-found'
      sites: string[]
    }

/** The sites a project (or every project) lists itself, besides the defaults. */
export function agentNetworkSitesFor(
  settings: AgentSandboxSettings,
  repo: string | null
): string[] {
  return repo ? (settings.projectSites[repo]?.sites ?? []) : settings.sites
}

/** One site added to or removed from a list; changes run one at a time. */
export async function changeAgentNetworkSite(
  change: AgentNetworkSiteChange
): Promise<AgentNetworkSiteChangeResult> {
  const parsed = normalizeSitePattern(change.site)
  const repo = change.project?.repo ?? null
  // Set inside the queued change when it refuses.
  const refused: { result: AgentNetworkSiteChangeResult | null } = {
    result: null
  }
  const settings = await update((current) => {
    const sites = agentNetworkSitesFor(current, repo)
    if (!parsed.ok) {
      refused.result = { ok: false, reason: 'invalid-site', sites }
      return current
    }
    const has = sites.includes(parsed.site)
    if (change.action === 'add' ? has : !has) {
      refused.result = {
        ok: false,
        reason: change.action === 'add' ? 'duplicate' : 'not-found',
        sites
      }
      return current
    }
    const next =
      change.action === 'add' ? [...sites, parsed.site] : sites.filter((s) => s !== parsed.site)
    if (!change.project) {
      return { ...current, sites: next }
    }
    const { [change.project.repo]: _old, ...others } = current.projectSites
    return {
      ...current,
      projectSites:
        next.length > 0
          ? {
              ...others,
              [change.project.repo]: { path: change.project.path, sites: next }
            }
          : others
    }
  })
  return refused.result ?? { ok: true, sites: agentNetworkSitesFor(settings, repo) }
}

/** The chat's next agent start runs outside the sandbox, once. */
export function grantAgentSandboxPass(sessionId: string): Promise<AgentSandboxSettings> {
  return update((settings) => ({
    ...settings,
    passes: {
      ...settings.passes,
      [sessionId]: Date.now() + AGENT_SANDBOX_PASS_MS
    }
  }))
}

/** True when the chat holds a pass; the pass is spent at once (in memory) and then on disk. */
export function takeAgentSandboxPass(sessionId: string | undefined): boolean {
  const settings = agentSandboxSettingsNow()
  if (!sessionId || !((settings.passes[sessionId] ?? 0) > Date.now())) {
    return false
  }
  const { [sessionId]: _spent, ...passes } = settings.passes
  if (cached) {
    cached = { ...cached, settings: { ...settings, passes } }
  }
  void update((current) => {
    const { [sessionId]: _gone, ...rest } = current.passes
    return { ...current, passes: rest }
  }).catch((error: unknown) => console.warn('[agent-sandbox] could not spend a pass', error))
  return true
}
