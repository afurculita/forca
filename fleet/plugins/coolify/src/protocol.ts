// The panel <-> worker contract: src/panel.tsx and src/worker.ts both read it.

export type Health = 'ok' | 'warn' | 'down' | 'deploying'
export type ResourceKind = 'application' | 'service' | 'database'

export type DeploymentView = {
  uuid: string
  status: string
  commit: string | null
  message: string | null
  at: number
  pageUrl: string | null
}

export type ResourceView = {
  uuid: string
  kind: ResourceKind
  name: string
  status: string
  health: Health
  detail: string
  domain: string | null
  pageUrl: string | null
  logsUrl: string | null
}

export type ProjectView = {
  uuid: string
  name: string
  environment: string
  resources: ResourceView[]
}

export type WorkspaceAppView = ResourceView & {
  deployments: DeploymentView[]
  linked: boolean
}

export type WorkspaceView = {
  name: string
  repo: string | null
  branch: string | null
  subfolder: string | null
  note: string | null
  apps: WorkspaceAppView[]
}

export type FailedDeploy = { appUuid: string; appName: string; deploymentUuid: string; at: number }

export type ViewState = {
  config: { ok: boolean; source: '1password' | 'plugin' | null; url: string; error: string | null }
  loading: boolean
  refreshedAt: number | null
  error: string | null
  unhealthy: number
  deploying: string[]
  projects: ProjectView[]
  workspace: WorkspaceView | null
  lastFailed: FailedDeploy | null
}

declare module 'orca' {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging needs an interface
  interface PluginRequests {
    'state.get': { output: ViewState }
    refresh: { output: ViewState }
    deploy: { input: { uuid: string }; output: { message: string } }
    restart: { input: { uuid: string; kind: ResourceKind }; output: { message: string } }
    'workspace.link': { input: { uuid: string; linked: boolean }; output: ViewState }
    'token.set': { input: { token: string; url?: string }; output: ViewState }
    'token.clear': { output: ViewState }
    'agent.ask': { input: { appUuid: string; deploymentUuid: string }; output: { message: string } }
  }
  // oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging needs an interface
  interface PluginPanelEvents {
    'state.changed': ViewState
  }
}
