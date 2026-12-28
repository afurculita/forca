// Talks to Coolify for the panel, keeps the status bar current and sends deploy alerts.
import type { OrcaWorkerApi } from 'orca/worker'
import {
  Coolify,
  CoolifyError,
  firstDomain,
  healthOf,
  matchApps,
  resourcePage,
  type Deployment,
  type Env,
  type Resource
} from './coolify'
import { gitInfo, readOnePassword, type RepoInfo } from './local'
import type {
  DeploymentView,
  FailedDeploy,
  ProjectView,
  ResourceView,
  ViewState,
  WorkspaceAppView,
  WorkspaceView
} from './protocol'

const DEFAULT_URL = 'http://fleet-orca:8000'
const DEFAULT_ITEM = 'op://AI Agents/Coolify API token'
const FAST_POLL_MS = 10_000
const ENV_TTL_MS = 10 * 60_000
const MAX_UNPINNED_MATCHES = 5

type WorkspaceRef = {
  key: string
  workspaceId: string | null
  name: string
  branch: string | null
  info: RepoInfo | null
}
type Running = { appUuid: string; appName: string }

function toTime(value: string | null | undefined): number {
  const parsed = value ? Date.parse(value) : Number.NaN
  return Number.isNaN(parsed) ? Date.now() : parsed
}

export default function activate(orca: OrcaWorkerApi): void {
  let client: Coolify | null = null
  let configSource: ViewState['config']['source'] = null
  let configError: string | null = null
  let envs: Env[] = []
  let envsAt = 0
  let resources: Resource[] = []
  let refreshedAt: number | null = null
  let lastError: string | null = null
  let loading = false
  let running: Map<string, Running> | null = null
  let lastFailed: FailedDeploy | null = null
  let workspace: WorkspaceRef | null = null
  let workspaceView: WorkspaceView | null = null
  const repoCache = new Map<string, RepoInfo>()
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastFullAt = 0
  let markReady: () => void = () => undefined
  const ready = new Promise<void>((resolve) => {
    markReady = resolve
  })

  const settingString = async (key: string, fallback: string): Promise<string> => {
    const value = await orca.settings.get(key).catch(() => undefined)
    return typeof value === 'string' && value.trim() ? value.trim() : fallback
  }

  async function connect(): Promise<Coolify | null> {
    if (client) {
      return client
    }
    const item = await settingString('onePasswordItem', DEFAULT_ITEM)
    try {
      const { token, url } = await readOnePassword(item)
      client = new Coolify(
        (url || (await settingString('url', DEFAULT_URL))).replace(/\/+$/, ''),
        token
      )
      configSource = '1password'
      configError = null
      return client
    } catch (error) {
      orca.log(`1Password lookup failed: ${String(error).trim().split('\n').pop()?.slice(0, 300)}`)
    }
    const saved = await orca.secrets.get('token').catch(() => null)
    if (saved) {
      client = new Coolify((await settingString('url', DEFAULT_URL)).replace(/\/+$/, ''), saved)
      configSource = 'plugin'
      configError = null
      return client
    }
    configSource = null
    configError = `No Coolify token. Add the 1Password item "${item.replace(/^op:\/\//, '')}" or paste a token below.`
    return null
  }

  function envOf(r: Resource): Env | undefined {
    return envs.find((e) => e.id === r.environmentId)
  }

  function viewOf(r: Resource): ResourceView {
    const deploying = [...(running?.values() ?? [])].some((d) => d.appUuid === r.uuid)
    const page = client ? resourcePage(client.url, r, envOf(r)) : null
    return {
      uuid: r.uuid,
      kind: r.kind,
      name: r.name,
      status: r.status,
      health: healthOf(r.status, deploying),
      detail: r.detail,
      domain: firstDomain(r.fqdn),
      pageUrl: page,
      logsUrl: page && r.kind === 'application' ? `${page}/logs` : page
    }
  }

  function deploymentView(d: Deployment): DeploymentView {
    return {
      uuid: d.deployment_uuid,
      status: d.status,
      commit: d.commit ? d.commit.slice(0, 7) : null,
      message: d.commit_message ? d.commit_message.split('\n')[0].slice(0, 80) : null,
      at: toTime(d.finished_at ?? d.created_at),
      pageUrl: client && d.deployment_url ? `${client.url}${d.deployment_url}` : null
    }
  }

  function projects(): ProjectView[] {
    const groups = new Map<string, ProjectView>()
    for (const r of resources) {
      const env = envOf(r)
      const key = env ? `${env.projectUuid}/${env.uuid}` : 'other'
      const group = groups.get(key) ?? {
        uuid: env?.projectUuid ?? 'other',
        name: env?.projectName ?? 'Other',
        environment: env?.name ?? '',
        resources: []
      }
      group.resources.push(viewOf(r))
      groups.set(key, group)
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  function state(): ViewState {
    const views = resources.map(viewOf)
    return {
      config: {
        ok: client !== null,
        source: configSource,
        url: client?.url ?? DEFAULT_URL,
        error: configError
      },
      loading,
      refreshedAt,
      error: lastError,
      unhealthy: views.filter((v) => v.health === 'warn' || v.health === 'down').length,
      deploying: [...new Set([...(running?.values() ?? [])].map((d) => d.appName))],
      projects: projects(),
      workspace: workspaceView,
      lastFailed
    }
  }

  async function publish(): Promise<void> {
    const s = state()
    orca.panels.post('state.changed', s)
    const bar = !s.config.ok
      ? {
          text: 'Coolify · set up',
          tone: 'warning' as const,
          tooltip: s.config.error ?? 'Coolify needs a token'
        }
      : s.error
        ? { text: 'Coolify · offline', tone: 'danger' as const, tooltip: s.error.slice(0, 250) }
        : s.deploying.length > 0
          ? {
              text: `Coolify · deploying ${s.deploying[0]}`.slice(0, 64),
              tone: 'accent' as const,
              tooltip: s.deploying.join(', ').slice(0, 250)
            }
          : s.unhealthy > 0
            ? {
                text: `Coolify · ${s.unhealthy} unhealthy`,
                tone: 'warning' as const,
                tooltip: 'Some Coolify resources are not healthy'
              }
            : {
                text: 'Coolify',
                tone: 'success' as const,
                tooltip: `All ${resources.length} Coolify resources are healthy`
              }
    await orca.host
      .call('statusBar.update', { id: 'coolify', ...bar, visible: true })
      .catch(() => undefined)
  }

  const linksKey = (ref: WorkspaceRef): string => `links:${ref.key}`

  async function readLinks(ref: WorkspaceRef): Promise<string[]> {
    const value = await orca.storage.get(linksKey(ref))
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  }

  async function repoInfo(path: string, local: boolean): Promise<RepoInfo> {
    const cached = repoCache.get(path)
    if (cached) {
      return cached
    }
    const info = await gitInfo(path, local)
    repoCache.set(path, info)
    return info
  }

  async function focusedWorkspace(): Promise<WorkspaceRef | null> {
    const ctx = await orca.host.call('workspace.readContext', {}).catch(() => null)
    if (!ctx) {
      return null
    }
    const list = await orca.host.call('workspace.list', {}).catch(() => null)
    const row =
      list?.workspaces.find((w) => w.id === ctx.workspaceId) ??
      list?.workspaces.find((w) => w.name === ctx.displayName && w.branch === ctx.branch)
    return {
      key: row?.projectId ?? row?.path ?? ctx.displayName,
      workspaceId: ctx.workspaceId ?? row?.id ?? null,
      name: ctx.displayName,
      branch: ctx.branch || row?.branch || null,
      info: row ? await repoInfo(row.path, row.hostId === null || row.hostId === 'local') : null
    }
  }

  async function buildWorkspace(): Promise<void> {
    const ref = workspace
    if (!ref || !client) {
      workspaceView = null
      return
    }
    const info = ref.info ?? { repo: null, subfolder: null, local: false }
    const links = await readLinks(ref)
    const linked = resources.filter((r) => links.includes(r.uuid))
    const matched = info.repo ? matchApps(resources, info.repo, ref.branch, info.subfolder) : []
    const extra = matched.filter((m) => !links.includes(m.uuid))
    const tooMany = linked.length === 0 && extra.length > MAX_UNPINNED_MATCHES
    const chosen = [...linked, ...(tooMany ? [] : extra)]
    let note: string | null = null
    if (tooMany) {
      note = `${extra.length} apps use ${info.repo}. Pin the ones you work on from the list below.`
    } else if (chosen.length === 0 && !info.local) {
      note = 'This workspace is not on this Mac. Pin its app from the list below.'
    } else if (chosen.length === 0 && !info.repo) {
      note = 'No git remote here. Pin an app from the list below.'
    } else if (chosen.length === 0) {
      note = `No Coolify app is built from ${info.repo}. Pin one from the list below.`
    }
    const apps: WorkspaceAppView[] = []
    for (const r of chosen) {
      const history =
        r.kind === 'application' ? await client.history(r.uuid, 5).catch(() => []) : []
      apps.push({
        ...viewOf(r),
        deployments: history.map(deploymentView),
        linked: links.includes(r.uuid)
      })
    }
    workspaceView = {
      name: ref.name,
      repo: info.repo,
      branch: ref.branch,
      subfolder: info.subfolder,
      note,
      apps
    }
  }

  async function settle(gone: [string, Running][]): Promise<void> {
    if (!client) {
      return
    }
    for (const [uuid, d] of gone) {
      const history = await client.history(d.appUuid, 5).catch(() => [])
      const done = history.find((h) => h.deployment_uuid === uuid)
      const status = done?.status ?? 'finished'
      if (status.startsWith('cancelled')) {
        continue
      }
      const failed = status === 'failed'
      if (failed) {
        lastFailed = {
          appUuid: d.appUuid,
          appName: d.appName,
          deploymentUuid: uuid,
          at: Date.now()
        }
        await orca.storage.set('lastFailed', lastFailed)
      }
      await orca.host
        .call('notifications.show', {
          title: failed ? `${d.appName} deploy failed` : `${d.appName} deployed`,
          body: failed
            ? 'Open the Coolify panel and press "Ask an agent why".'
            : (done?.commit_message?.split('\n')[0] ?? 'The new version is live.').slice(0, 120)
        })
        .catch(() => undefined)
    }
  }

  async function pollRunning(c: Coolify): Promise<void> {
    const now = await c.running()
    const next = new Map<string, Running>(
      now.map((d) => [
        d.deployment_uuid,
        { appUuid: d.application_uuid ?? '', appName: d.application_name ?? 'App' }
      ])
    )
    const gone = running ? [...running].filter(([uuid]) => !next.has(uuid)) : []
    running = next
    if (gone.length > 0) {
      await settle(gone)
      lastFullAt = 0
    }
  }

  async function refresh(full: boolean): Promise<void> {
    if (loading) {
      return
    }
    loading = true
    try {
      const c = await connect()
      if (!c) {
        return
      }
      await pollRunning(c)
      if (full || Date.now() - lastFullAt > 60_000) {
        if (Date.now() - envsAt > ENV_TTL_MS) {
          envs = await c.environments()
          envsAt = Date.now()
        }
        resources = await c.resources()
        lastFullAt = Date.now()
        await buildWorkspace()
      }
      refreshedAt = Date.now()
      lastError = null
    } catch (error) {
      lastError = String(error instanceof Error ? error.message : error)
      if (error instanceof CoolifyError && error.status === 401) {
        client = null
      }
      orca.log(`refresh failed: ${lastError}`)
    } finally {
      loading = false
      await publish()
    }
  }

  async function loop(): Promise<void> {
    const deploying = (running?.size ?? 0) > 0
    await refresh(!deploying)
    const seconds = Number(await orca.settings.get('pollSeconds').catch(() => 120)) || 120
    timer = setTimeout(() => void loop(), (running?.size ?? 0) > 0 ? FAST_POLL_MS : seconds * 1000)
  }

  function kick(): void {
    if (timer) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => void loop(), 1500)
  }

  async function onWorkspaceChange(): Promise<void> {
    workspace = await focusedWorkspace()
    await buildWorkspace().catch(() => undefined)
    await publish()
  }

  async function deployWorkspaceApp(): Promise<string> {
    const apps = workspaceView?.apps.filter((a) => a.kind === 'application') ?? []
    if (!client) {
      return configError ?? 'Coolify is not set up.'
    }
    if (apps.length === 0) {
      return workspaceView?.note ?? 'No Coolify app for this workspace.'
    }
    const pinned = apps.filter((a) => a.linked)
    const target = apps.length === 1 ? apps[0] : pinned.length === 1 ? pinned[0] : null
    if (!target) {
      return `${apps.length} apps match this workspace (${apps.map((a) => a.name).join(', ')}). Deploy from the panel.`
    }
    const message = await client.deploy(target.uuid)
    kick()
    return `${target.name}: ${message}`
  }

  async function askAgent(appUuid: string, deploymentUuid: string): Promise<string> {
    const ref = workspace ?? (await focusedWorkspace())
    if (!ref?.workspaceId) {
      return 'Open a workspace first: the agent starts there.'
    }
    const app = resources.find((r) => r.uuid === appUuid)
    const agent = await settingString('agent', 'claude')
    const prompt = [
      `The Coolify deployment ${deploymentUuid} of the application "${app?.name ?? appUuid}" (uuid ${appUuid}) failed.`,
      'Use the coolify MCP tools (get_deployment with include_log_summary, then get_application) to find out why.',
      'Then find the cause in this repository and propose a fix. Do not deploy or change Coolify unless I ask.'
    ].join(' ')
    await orca.host.call('agent.launch', { workspaceId: ref.workspaceId, agent, prompt })
    return `Started ${agent} in ${ref.name}.`
  }

  orca.panels.handle('state.get', async () => {
    await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 15_000))])
    return state()
  })
  orca.panels.handle('refresh', async () => {
    envsAt = 0
    await refresh(true)
    return state()
  })
  orca.panels.handle('deploy', async ({ uuid }) => {
    const c = await connect()
    if (!c) {
      throw new Error(configError ?? 'Coolify is not set up.')
    }
    const message = await c.deploy(uuid)
    kick()
    return { message }
  })
  orca.panels.handle('restart', async ({ uuid, kind }) => {
    const c = await connect()
    if (!c) {
      throw new Error(configError ?? 'Coolify is not set up.')
    }
    const message = await c.restart(uuid, kind)
    kick()
    return { message }
  })
  orca.panels.handle('workspace.link', async ({ uuid, linked }) => {
    if (!workspace) {
      workspace = await focusedWorkspace()
    }
    if (!workspace) {
      throw new Error('No workspace is focused.')
    }
    const links = (await readLinks(workspace)).filter((l) => l !== uuid)
    await orca.storage.set(linksKey(workspace), linked ? [...links, uuid] : links)
    await buildWorkspace()
    await publish()
    return state()
  })
  orca.panels.handle('token.set', async ({ token, url }) => {
    if (!token.trim()) {
      throw new Error('The token is empty.')
    }
    await orca.secrets.set('token', token.trim())
    if (url?.trim()) {
      await orca.settings.set('url', url.trim())
    }
    client = null
    await refresh(true)
    return state()
  })
  orca.panels.handle('token.clear', async () => {
    await orca.secrets.delete('token')
    client = null
    configSource = null
    await refresh(true)
    return state()
  })
  orca.panels.handle('agent.ask', async ({ appUuid, deploymentUuid }) => ({
    message: await askAgent(appUuid, deploymentUuid)
  }))

  orca.commands.register('coolify.deployWorkspace', () => deployWorkspaceApp())
  orca.commands.register('coolify.askLastFailed', async () =>
    lastFailed
      ? askAgent(lastFailed.appUuid, lastFailed.deploymentUuid)
      : 'No failed deploy seen yet.'
  )
  orca.commands.register('coolify.refresh', async () => {
    envsAt = 0
    await refresh(true)
    const s = state()
    return (
      s.error ??
      `${resources.length} resources, ${s.unhealthy} unhealthy, ${s.deploying.length} deploying.`
    )
  })

  orca.events.on('workspace.changed', () => onWorkspaceChange())
  orca.settings.onDidChange(() => {
    client = null
    kick()
  })

  void (async () => {
    const saved = await orca.storage.get('lastFailed').catch(() => null)
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      lastFailed = saved as FailedDeploy
    }
    workspace = await focusedWorkspace()
    await loop()
  })().finally(() => markReady())
}

export function deactivate(): void {}
