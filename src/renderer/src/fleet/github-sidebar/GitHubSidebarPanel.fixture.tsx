import { defineFixture } from '../../component-fixtures/component-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import type { GitHubRepoRun } from '../../../../shared/fleet/github-repo/github-repo-types'
import type { GitHubWorkItem } from '../../../../shared/github/work-items/work-item-types'
import { repoKey } from './github-sidebar-refresh'
import { setEntry, setError, setFolded } from './github-sidebar-store'
import GitHubSidebarPanel from './GitHubSidebarPanel'

const WORKTREE = makeWorktree({
  id: 'repo-1::/forca',
  repoId: 'repo-1',
  path: '/forca',
  hostId: 'local'
})
const KEY = repoKey({ target: { kind: 'local' }, repoId: 'repo-1' })
const MIN = 60_000

function run(id: number, over: Partial<GitHubRepoRun>): GitHubRepoRun {
  const now = Date.now()
  return {
    id,
    workflow: 'CI',
    title: 'Room head shows task key',
    branch: 'fix-login',
    event: 'push',
    actor: 'sam',
    state: 'success',
    conclusion: 'success',
    attempt: 1,
    startedAt: new Date(now - 4 * MIN).toISOString(),
    updatedAt: new Date(now - 10 * MIN).toISOString(),
    url: `https://github.com/acme/forca/actions/runs/${id}`,
    ...over
  }
}

function item(number: number, over: Partial<GitHubWorkItem>): GitHubWorkItem {
  return {
    id: String(number),
    type: 'pr',
    number,
    title: 'Room head shows task key',
    state: 'open',
    url: `https://github.com/acme/forca/pull/${number}`,
    labels: [],
    updatedAt: new Date().toISOString(),
    author: 'sam',
    repoId: 'repo-1',
    ...over
  }
}

function seed(): void {
  const now = Date.now()
  setEntry(KEY, 'status', {
    slug: 'acme/forca',
    url: 'https://github.com/acme/forca',
    defaultBranch: 'main',
    running: 2,
    defaultBranchState: 'success'
  })
  setEntry(KEY, 'runs', [
    run(1, {
      state: 'running',
      conclusion: null,
      startedAt: new Date(now - 3 * MIN - 12_000).toISOString()
    }),
    run(2, {
      workflow: 'Release',
      branch: 'main',
      title: 'v1.4.317',
      actor: 'schedule',
      state: 'queued',
      conclusion: null
    }),
    run(3, {
      workflow: 'E2E',
      branch: 'rooms-simplify',
      title: '3 of 41 jobs failed',
      state: 'failure',
      conclusion: 'failure',
      updatedAt: new Date(now - 120 * MIN).toISOString()
    }),
    run(4, { branch: 'main', title: 'PDF text for tab chat' })
  ])
  setEntry(KEY, 'prs', {
    total: 5,
    forYou: 1,
    items: [
      item(412, { checksStatus: 'success', branchName: 'fix-login' }),
      item(409, {
        title: 'PDF text for tab chat',
        checksStatus: 'failure',
        branchName: 'pdf-text',
        author: 'alex'
      }),
      item(401, { title: 'GitHub pack', state: 'draft', branchName: 'github-pack', author: 'alex' })
    ]
  })
  setEntry(KEY, 'issues', {
    total: 12,
    forYou: 1,
    items: [
      item(398, {
        type: 'issue',
        title: 'Move hides the page',
        url: 'https://github.com/acme/forca/issues/398'
      }),
      item(395, {
        type: 'issue',
        title: 'Calls: Zoom import fails',
        author: 'kim',
        url: 'https://github.com/acme/forca/issues/395'
      })
    ]
  })
  seedRepoSections(now)
  // Why: fold states persist in the fixture browser's storage between shots.
  foldOnly()
}

function seedRepoSections(now: number): void {
  const at = (minutes: number): string => new Date(now - minutes * MIN).toISOString()
  setEntry(KEY, 'branches', [
    { name: 'fix-login', ahead: 4, behind: 1, committedAt: at(25), pullRequest: 412 },
    { name: 'rooms/simplify', ahead: 12, behind: 0, committedAt: at(180), pullRequest: null }
  ])
  setEntry(KEY, 'releases', [
    {
      name: 'v1.4.318',
      tag: 'v1.4.318',
      draft: true,
      prerelease: false,
      publishedAt: null,
      url: 'https://github.com/acme/forca/releases/tag/v1.4.318'
    },
    {
      name: 'Winter build',
      tag: 'v1.4.317',
      draft: false,
      prerelease: false,
      publishedAt: at(26 * 60),
      url: 'https://github.com/acme/forca/releases/tag/v1.4.317'
    }
  ])
  setEntry(KEY, 'deployments', [
    {
      environment: 'production',
      state: 'success',
      createdAt: at(90),
      commit: 'a1b2c3d',
      url: null
    },
    { environment: 'staging', state: 'failure', createdAt: at(15), commit: 'e4f5a6b', url: null }
  ])
  setEntry(KEY, 'alerts', {
    dependabot: { critical: 0, high: 2, medium: 1, low: 0 },
    codeScanning: { critical: 1, high: 0, medium: 0, low: 0 }
  })
}

const store = {
  activeWorktreeId: WORKTREE.id,
  worktreesByRepo: { 'repo-1': [WORKTREE] }
}

export const open = defineFixture({
  width: 360,
  store,
  setup: seed,
  render: () => (
    <div className="h-[640px] bg-sidebar">
      <GitHubSidebarPanel />
    </div>
  )
})

export const issuesError = defineFixture({
  width: 360,
  store,
  setup: () => {
    seed()
    setError(KEY, 'issues', 'GitHub is not reachable right now.')
  },
  render: () => (
    <div className="h-[640px] bg-sidebar">
      <GitHubSidebarPanel />
    </div>
  )
})

function focusRun(id: number): (frame: HTMLElement) => void {
  return (frame) =>
    frame.querySelector<HTMLButtonElement>(`[data-github-row="run-${id}"] > button`)?.focus()
}

const panel = (): React.JSX.Element => (
  <div className="h-[360px] bg-sidebar">
    <GitHubSidebarPanel />
  </div>
)

export const failedRunActions = defineFixture({
  width: 360,
  store,
  setup: seed,
  interact: focusRun(3),
  render: panel
})

export const runningRunActions = defineFixture({
  width: 360,
  store,
  setup: seed,
  interact: focusRun(1),
  render: panel
})

function foldOnly(...ids: string[]): void {
  for (const id of [
    'actions',
    'prs',
    'issues',
    'branches',
    'releases',
    'deployments',
    'security'
  ]) {
    setFolded(KEY, id, ids.includes(id))
  }
}

const tallPanel = (): React.JSX.Element => (
  <div className="h-[560px] bg-sidebar">
    <GitHubSidebarPanel />
  </div>
)

export const repoSections = defineFixture({
  width: 360,
  store,
  setup: () => {
    seed()
    foldOnly('actions', 'prs', 'issues')
  },
  render: tallPanel
})

export const noAlertAccess = defineFixture({
  width: 360,
  store,
  setup: () => {
    seed()
    setEntry(KEY, 'alerts', { dependabot: 'noAccess', codeScanning: 'noAccess' })
    foldOnly('actions', 'prs', 'issues', 'branches', 'releases')
  },
  render: tallPanel
})
