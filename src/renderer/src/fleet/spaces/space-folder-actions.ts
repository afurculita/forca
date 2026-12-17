import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { upsertAddedRepoWithProjectHostSetup } from '@/components/sidebar/project-admission/completion/add-repo-store-upsert'
import { ensureHomeFolder, spaceLooks } from './space-home'
import { useSpaceRecords } from './space-records-store'
import { recordOfRepo } from './space-records'
import type { SpaceId } from './spaces-model'

type Repo = AppState['repos'][number]

// How long a picked folder may wait for its project (git, or the "add as a folder" dialog).
const ADOPT_WAIT_MS = 5 * 60_000

function samePath(a: string, b: string): boolean {
  return a.replace(/\/+$/, '') === b.replace(/\/+$/, '')
}

/** A project joins the space; a project already in another space moves after a confirm. */
export function joinSpace(space: SpaceId, repoId: string): boolean {
  const records = useSpaceRecords.getState()
  if (space === repoId || records.records[space]?.homeRepoId === repoId) {
    return true
  }
  const repos = useAppStore.getState().repos
  const owner = recordOfRepo(records.records, repoId)
  if (owner && owner.id !== space && owner.homeRepoId === repoId) {
    toast.error('That folder is another space’s own folder.')
    return false
  }
  if (owner && owner.id !== space) {
    const name = repos.find((repo) => repo.id === repoId)?.displayName ?? 'This folder'
    if (!window.confirm(`${name} is in the space “${owner.name}”. Move it here?`)) {
      return false
    }
  }
  records.addMember(
    space,
    repoId,
    repos.find((repo) => repo.id === space)
  )
  return true
}

/** Waits for a project at `path` (added directly, or after upstream's "add as a folder" dialog). */
function adoptWhenAdded(space: SpaceId, path: string): void {
  const find = (repos: readonly Repo[]): Repo | undefined =>
    repos.find((repo) => samePath(repo.path, path))
  let repos = useAppStore.getState().repos
  const found = find(repos)
  if (found) {
    joinSpace(space, found.id)
    return
  }
  const stop = subscribeAppStoreKeys(['repos'], () => {
    const previous = repos
    repos = useAppStore.getState().repos
    if (repos === previous) {
      return
    }
    const repo = find(repos)
    if (repo) {
      stop()
      clearTimeout(timer)
      joinSpace(space, repo.id)
    }
  })
  const timer = setTimeout(stop, ADOPT_WAIT_MS)
}

/** "+ A folder on this Mac": a git repo joins with its workspaces, any other folder as a folder. */
export async function addFolderFromMac(space: SpaceId): Promise<void> {
  const path = await window.api.repos.pickFolder()
  if (!path) {
    return
  }
  adoptWhenAdded(space, path)
  const existing = useAppStore.getState().repos.find((repo) => samePath(repo.path, path))
  if (!existing) {
    // Not a git repo: upstream asks to add it as a folder; the project joins once it is added.
    await useAppStore.getState().addRepoPath(path)
  }
}

function homeRepo(space: SpaceId): Repo | undefined {
  const home = useSpaceRecords.getState().records[space]?.homeRepoId
  return home ? useAppStore.getState().repos.find((repo) => repo.id === home) : undefined
}

/** "+ Clone a git repo from a URL": cloned into the space folder, then added. */
export async function cloneIntoSpace(space: SpaceId, url: string): Promise<void> {
  if (!(await ensureHomeFolder(space))) {
    return
  }
  const home = homeRepo(space)
  if (!home) {
    return
  }
  const id = toast.loading(`Cloning ${url}…`)
  try {
    const cloned = await window.api.repos.clone({ url, destination: home.path })
    const { repo } = upsertAddedRepoWithProjectHostSetup(cloned, { runtimeEnvironmentId: null })
    await useAppStore.getState().fetchWorktrees(repo.id)
    joinSpace(space, repo.id)
    toast.success(`Cloned ${repo.displayName}`, { id })
  } catch (error) {
    toast.error('Clone failed', {
      id,
      description: error instanceof Error ? error.message : String(error)
    })
  }
}

/** "+ New empty folder": made inside the space folder and added as a folder. */
export async function newFolderInSpace(space: SpaceId, name: string): Promise<void> {
  if (!(await ensureHomeFolder(space))) {
    return
  }
  const home = homeRepo(space)
  if (!home) {
    return
  }
  const result = await window.api.repos.create({ parentPath: home.path, name, kind: 'folder' })
  if ('error' in result) {
    toast.error('Could not make the folder', { description: result.error })
    return
  }
  const { repo } = upsertAddedRepoWithProjectHostSetup(result.repo, { runtimeEnvironmentId: null })
  await useAppStore.getState().fetchWorktrees(repo.id)
  joinSpace(space, repo.id)
}

/** "Turn the space folder into a git repo": `git init`; upstream's check upgrades the project. */
export async function turnHomeIntoGit(space: SpaceId): Promise<void> {
  if (!(await ensureHomeFolder(space))) {
    return
  }
  const home = homeRepo(space)
  const api = window.api.fleet?.spaces
  if (!home || !api) {
    return
  }
  const result = await api.gitInit(home.path)
  if (result.ok) {
    toast.success(`${spaceLooks(space)?.name ?? 'The space folder'} is now a git repo.`, {
      description: 'Its tabs and chats stay. Branches show here in a few seconds.'
    })
  } else {
    toast.error('Could not turn it into a git repo', { description: result.message })
  }
}

/** A project leaves the space and becomes a space by itself again. */
export function leaveSpace(repoId: string): void {
  useSpaceRecords.getState().removeMember(repoId)
}
