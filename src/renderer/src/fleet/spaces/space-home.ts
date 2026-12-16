import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { upsertAddedRepoWithProjectHostSetup } from '@/components/sidebar/project-admission/completion/add-repo-store-upsert'
import type { RepoIcon } from '../../../../shared/repository/appearance/repo-icon'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { useSpaceRecords } from './space-records-store'
import { recordLooks, spaceFolderName, type SpaceRecordsSaved } from './space-records'
import type { SpaceId } from './spaces-model'

type Records = SpaceRecordsSaved['records']

/** The space folder's only workspace (`repoId::path`), once the folder is made and listed. */
export function homeWorktreeId(
  state: AppState,
  space: SpaceId,
  records: Records = useSpaceRecords.getState().records
): string | null {
  const home = records[space]?.homeRepoId
  return home ? (selectWorktreesByRepo(state)[home]?.[0]?.id ?? null) : null
}

/** The space's name, colour and icon: its record's, else its project's. */
export function spaceLooks(
  space: SpaceId
): { name: string; color: string; icon: RepoIcon | null } | null {
  const record = useSpaceRecords.getState().records[space]
  const repos = useAppStore.getState().repos
  if (record) {
    return recordLooks(
      record,
      repos.find((entry) => entry.id === space),
      repos.find((entry) => entry.id === record.homeRepoId)
    )
  }
  const repo = repos.find((entry) => entry.id === space)
  return repo
    ? { name: repo.displayName, color: repo.badgeColor, icon: repo.repoIcon ?? null }
    : null
}

/**
 * Makes `~/Forca/Spaces/<name>` as a folder project (" 2", " 3" when the name is taken) and lists
 * its workspace. Returns the project id.
 */
async function makeSpaceFolder(name: string, color: string): Promise<string | null> {
  const api = window.api.fleet?.spaces
  if (!api) {
    return null
  }
  const parentPath = await api.foldersParent()
  const taken: string[] = []
  for (let attempt = 0; attempt < 20; attempt++) {
    const folder = spaceFolderName(name, taken)
    const result = await window.api.repos.create({ parentPath, name: folder, kind: 'folder' })
    if ('error' in result) {
      if (result.errorCode === 'targetNotEmpty') {
        taken.push(folder)
        continue
      }
      toast.error('Could not make the space folder', { description: result.error })
      return null
    }
    const { repo } = upsertAddedRepoWithProjectHostSetup(result.repo, {
      runtimeEnvironmentId: null
    })
    if (repo.badgeColor !== color) {
      void useAppStore.getState().updateRepo(repo.id, { badgeColor: color })
    }
    await useAppStore.getState().fetchWorktrees(repo.id)
    return repo.id
  }
  toast.error('Could not make the space folder', { description: 'Every name was taken.' })
  return null
}

const making = new Map<SpaceId, Promise<string | null>>()

/**
 * The space's folder workspace, made the first time it is needed (a link from another app). A space
 * that is one project becomes a record that keeps the project's id, so pins and history stay.
 */
export function ensureHomeFolder(space: SpaceId): Promise<string | null> {
  const ready = homeWorktreeId(useAppStore.getState(), space)
  if (ready) {
    return Promise.resolve(ready)
  }
  const pending = making.get(space)
  if (pending) {
    return pending
  }
  const run = async (): Promise<string | null> => {
    const looks = spaceLooks(space)
    if (!looks) {
      return null
    }
    const records = useSpaceRecords.getState()
    const record = records.records[space]
    const homeRepoId = record?.homeRepoId ?? (await makeSpaceFolder(looks.name, looks.color))
    if (!homeRepoId) {
      return null
    }
    if (record) {
      records.updateRecord(space, { homeRepoId })
    } else {
      records.putRecord({ id: space, ...looks, homeRepoId, members: [space] })
    }
    let id = homeWorktreeId(useAppStore.getState(), space)
    if (!id) {
      await useAppStore.getState().fetchWorktrees(homeRepoId)
      id = homeWorktreeId(useAppStore.getState(), space)
    }
    return id
  }
  const promise = run().finally(() => making.delete(space))
  making.set(space, promise)
  return promise
}

/** A new space with its own folder. Returns its id, or null when the folder could not be made. */
export async function createSpace(looks: {
  name: string
  color: string
  icon: RepoIcon | null
}): Promise<SpaceId | null> {
  const homeRepoId = await makeSpaceFolder(looks.name, looks.color)
  if (!homeRepoId) {
    return null
  }
  const id = `space-${createNonSecureContextUuid()}`
  useSpaceRecords.getState().putRecord({ id, ...looks, homeRepoId, members: [] })
  return id
}
