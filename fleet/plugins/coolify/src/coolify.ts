// Coolify REST client and the pure helpers the worker builds its view from.
import type { Health, ResourceKind } from './protocol'

export type Env = {
  id: number
  name: string
  uuid: string
  projectUuid: string
  projectName: string
}

export type Resource = {
  uuid: string
  kind: ResourceKind
  name: string
  status: string
  fqdn: string | null
  environmentId: number | null
  gitRepository: string | null
  gitBranch: string | null
  baseDirectory: string | null
  detail: string
}

export type Deployment = {
  deployment_uuid: string
  application_uuid?: string
  application_name?: string
  status: string
  commit?: string | null
  commit_message?: string | null
  created_at?: string
  finished_at?: string | null
  deployment_url?: string | null
}

type Json = Record<string, unknown>

export class CoolifyError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export class Coolify {
  readonly url: string
  readonly #token: string
  constructor(url: string, token: string) {
    this.url = url
    this.#token = token
  }

  private async call(method: 'GET' | 'POST', path: string): Promise<unknown> {
    const response = await fetch(`${this.url}/api/v1${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.#token}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(20_000)
    })
    const text = await response.text()
    const body: unknown = text ? JSON.parse(text) : null
    if (!response.ok) {
      const message =
        body && typeof body === 'object' && 'message' in body
          ? String((body as Json).message)
          : text
      throw new CoolifyError(
        `Coolify ${response.status}: ${message.slice(0, 200)}`,
        response.status
      )
    }
    return body
  }

  async environments(): Promise<Env[]> {
    const projects = (await this.call('GET', '/projects')) as Json[]
    const out: Env[] = []
    for (let i = 0; i < projects.length; i += 4) {
      const batch = await Promise.all(
        projects
          .slice(i, i + 4)
          .map((p) => this.call('GET', `/projects/${String(p.uuid)}`) as Promise<Json>)
      )
      for (const project of batch) {
        for (const env of (project.environments as Json[] | undefined) ?? []) {
          out.push({
            id: Number(env.id),
            name: String(env.name),
            uuid: String(env.uuid),
            projectUuid: String(project.uuid),
            projectName: String(project.name)
          })
        }
      }
    }
    return out
  }

  async resources(): Promise<Resource[]> {
    const [apps, services, databases] = (await Promise.all([
      this.call('GET', '/applications'),
      this.call('GET', '/services'),
      this.call('GET', '/databases')
    ])) as Json[][]
    const base = (r: Json, kind: ResourceKind, detail: string): Resource => ({
      uuid: String(r.uuid),
      kind,
      name: String(r.name),
      status: String(r.status ?? 'unknown'),
      fqdn: typeof r.fqdn === 'string' && r.fqdn ? r.fqdn : null,
      environmentId: typeof r.environment_id === 'number' ? r.environment_id : null,
      gitRepository: typeof r.git_repository === 'string' ? r.git_repository : null,
      gitBranch: typeof r.git_branch === 'string' ? r.git_branch : null,
      baseDirectory: typeof r.base_directory === 'string' ? r.base_directory : null,
      detail
    })
    return [
      ...apps.map((r) => base(r, 'application', 'app')),
      ...services.map((r) => base(r, 'service', 'service')),
      ...databases.map((r) =>
        base(r, 'database', String(r.database_type ?? 'database').replace(/^standalone-/, ''))
      )
    ]
  }

  async running(): Promise<Deployment[]> {
    return (await this.call('GET', '/deployments')) as Deployment[]
  }

  async history(appUuid: string, take: number): Promise<Deployment[]> {
    const body = (await this.call(
      'GET',
      `/deployments/applications/${appUuid}?skip=0&take=${take}`
    )) as {
      deployments?: Deployment[]
    }
    return body.deployments ?? []
  }

  async deploy(uuid: string): Promise<string> {
    const body = (await this.call('POST', `/deploy?uuid=${encodeURIComponent(uuid)}`)) as {
      deployments?: { message?: string }[]
    }
    return body.deployments?.[0]?.message ?? 'Deploy queued.'
  }

  async restart(uuid: string, kind: ResourceKind): Promise<string> {
    const path = { application: 'applications', service: 'services', database: 'databases' }[kind]
    const body = (await this.call('POST', `/${path}/${uuid}/restart`)) as {
      message?: string
    } | null
    return body?.message ?? 'Restart queued.'
  }
}

export function healthOf(status: string, deploying: boolean): Health {
  if (deploying) {
    return 'deploying'
  }
  const s = status.toLowerCase()
  if (s.startsWith('exited') || s.startsWith('stopped') || s.includes('restarting')) {
    return 'down'
  }
  if (s.includes('unhealthy') || s.startsWith('degraded') || s.includes('starting')) {
    return 'warn'
  }
  return 'ok'
}

/** `owner/repo` from `owner/repo`, an https URL or an scp-style ssh address. */
export function repoSlug(remote: string | null): string | null {
  if (!remote) {
    return null
  }
  const cleaned = remote
    .trim()
    .replace(/\.git$/, '')
    .replace(/\/+$/, '')
  const match = cleaned.match(/(?:^|[/:])([^/:]+\/[^/:]+)$/)
  return match ? match[1].toLowerCase() : null
}

export function firstDomain(fqdn: string | null): string | null {
  const first = fqdn?.split(',')[0]?.trim()
  return first ? first.replace(/^https?:\/\//, '') : null
}

/** Apps built from this repo; inside a subfolder, only apps whose base folder overlaps it. */
export function matchApps(
  resources: Resource[],
  repo: string,
  branch: string | null,
  subfolder: string | null
): Resource[] {
  const apps = resources.filter(
    (r) => r.kind === 'application' && repoSlug(r.gitRepository) === repo
  )
  const inFolder = subfolder
    ? apps.filter((a) => {
        const base = (a.baseDirectory ?? '/').replace(/^\/+|\/+$/g, '')
        return (
          base !== '' &&
          (subfolder === base ||
            subfolder.startsWith(`${base}/`) ||
            base.startsWith(`${subfolder}/`))
        )
      })
    : apps
  const onBranch = branch ? inFolder.filter((a) => a.gitBranch === branch) : []
  return onBranch.length > 0 ? onBranch : inFolder
}

export function resourcePage(url: string, r: Resource, env: Env | undefined): string | null {
  if (!env) {
    return null
  }
  return `${url}/project/${env.projectUuid}/environment/${env.uuid}/${r.kind}/${r.uuid}`
}
