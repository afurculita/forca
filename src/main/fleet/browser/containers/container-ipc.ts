import { BrowserWindow, ipcMain, session } from 'electron'
import {
  FORCA_BROWSER_CONTAINER_CHANNELS as CHANNELS,
  MAX_CONTAINERS_PER_PROFILE,
  normalizeContainerLook,
  type ForcaContainer,
  type ForcaContainerView
} from '../../../../shared/fleet/browser-containers'
import { browserSessionRegistry as registry } from '../../../browser/sessions/profiles/browser-session-registry'
import { isTrustedBrowserRenderer } from '../../../ipc/browser/browser-renderer-trust'
import { boundLocalSshBrowserPartitionsForProfile } from '../../../browser/routing/local-host-partitions/local-ssh-browser-partition-bindings'
import { getSshTargetRegistryStore } from '../../../ssh/targets/ssh-target-registry'
import { readContainers, updateContainers } from './container-store'

function broadcastChanged(): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send(CHANNELS.changed)
    }
  }
}

async function isContainerId(id: unknown): Promise<boolean> {
  return typeof id === 'string' && (await readContainers()).some((container) => container.id === id)
}

function viewOf(container: ForcaContainer): ForcaContainerView | null {
  const partition = registry.getProfile(container.id)?.partition
  return partition && registry.getProfile(container.parentProfileId)
    ? { ...container, partition }
    : null
}

/** A profile deleted elsewhere (CLI, another window) takes its containers with it. */
async function pruneOrphans(): Promise<void> {
  const orphans = (await readContainers()).filter(
    (container) =>
      registry.getProfile(container.id) && !registry.getProfile(container.parentProfileId)
  )
  if (orphans.length === 0) {
    return
  }
  await Promise.all(orphans.map((container) => registry.deleteProfile(container.id)))
  const gone = new Set(orphans.map((container) => container.id))
  await updateContainers((list) => list.filter((container) => !gone.has(container.id)))
  broadcastChanged()
}

async function listContainers(): Promise<ForcaContainerView[]> {
  await pruneOrphans()
  return (await readContainers()).flatMap((container) => viewOf(container) ?? [])
}

async function createContainer(
  parentProfileId: unknown,
  rawLook: unknown
): Promise<ForcaContainerView | null> {
  const look = normalizeContainerLook(rawLook)
  if (
    !look ||
    typeof parentProfileId !== 'string' ||
    !registry.getProfile(parentProfileId) ||
    (await isContainerId(parentProfileId)) ||
    (await readContainers()).filter((c) => c.parentProfileId === parentProfileId).length >=
      MAX_CONTAINERS_PER_PROFILE
  ) {
    return null
  }
  const profile = await registry.createProfile('isolated', `${look.name} container`)
  if (!profile) {
    return null
  }
  const container: ForcaContainer = { id: profile.id, parentProfileId, ...look }
  await updateContainers((list) => [...list, container])
  broadcastChanged()
  return { ...container, partition: profile.partition }
}

async function updateContainer(id: unknown, rawLook: unknown): Promise<boolean> {
  const look = normalizeContainerLook(rawLook)
  if (!look || !(await isContainerId(id))) {
    return false
  }
  await updateContainers((list) =>
    list.map((container) => (container.id === id ? { ...container, ...look } : container))
  )
  broadcastChanged()
  return true
}

async function removeContainer(id: unknown): Promise<boolean> {
  if (typeof id !== 'string' || !(await isContainerId(id))) {
    return false
  }
  // Deleting the storage profile wipes its partition folder and every store keyed by its id.
  if (registry.getProfile(id) && !(await registry.deleteProfile(id))) {
    return false
  }
  await updateContainers((list) => list.filter((container) => container.id !== id))
  broadcastChanged()
  return true
}

async function clearContainerData(id: unknown): Promise<boolean> {
  if (typeof id !== 'string' || !(await isContainerId(id))) {
    return false
  }
  const partition = registry.getProfile(id)?.partition
  // Upstream's cookie clear also drops the saved session-cookie snapshot that would restore them.
  if (!partition || !(await registry.clearProfileSessionCookies(id))) {
    return false
  }
  // An SSH workspace's pages in this container keep their own jar per host; clear those too.
  const targetIds = (getSshTargetRegistryStore()?.listTargets() ?? []).map((target) => target.id)
  const sshPartitions = boundLocalSshBrowserPartitionsForProfile(targetIds, id)
  try {
    for (const jarPartition of [partition, ...sshPartitions]) {
      const jar = session.fromPartition(jarPartition)
      await jar.clearStorageData()
      await jar.clearCache()
      await jar.clearAuthCache()
    }
    return true
  } catch {
    return false
  }
}

export function registerBrowserContainerIpc(): void {
  // Load now so extensions and site settings know which profiles are containers before pages open.
  void readContainers()
  const trusted = (event: Electron.IpcMainInvokeEvent): boolean =>
    isTrustedBrowserRenderer(event.sender)
  ipcMain.handle(CHANNELS.list, (event) => (trusted(event) ? listContainers() : []))
  ipcMain.handle(CHANNELS.create, (event, parentProfileId: unknown, look: unknown) =>
    trusted(event) ? createContainer(parentProfileId, look) : null
  )
  ipcMain.handle(CHANNELS.update, (event, id: unknown, look: unknown) =>
    trusted(event) ? updateContainer(id, look) : false
  )
  ipcMain.handle(CHANNELS.remove, (event, id: unknown) =>
    trusted(event) ? removeContainer(id) : false
  )
  ipcMain.handle(CHANNELS.clearData, (event, id: unknown) =>
    trusted(event) ? clearContainerData(id) : false
  )
}
