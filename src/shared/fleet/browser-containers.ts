/**
 * Browser containers: named cookie jars inside one browser profile. Each container is a hidden
 * isolated profile in upstream's registry, so tabs, links, popups and restore keep it for free.
 */
export type ForcaContainerLook = { name: string; color: string; icon: string }

export type ForcaContainer = ForcaContainerLook & {
  /** The hidden registry profile that holds this container's storage. */
  id: string
  parentProfileId: string
}

/** A container whose storage profile exists in this Orca profile's registry. */
export type ForcaContainerView = ForcaContainer & { partition: string }

export type ForcaBrowserContainersApi = {
  list: () => Promise<ForcaContainerView[]>
  create: (parentProfileId: string, look: ForcaContainerLook) => Promise<ForcaContainerView | null>
  update: (id: string, look: ForcaContainerLook) => Promise<boolean>
  /** Deletes the container and all its site data. */
  remove: (id: string) => Promise<boolean>
  /** Clears cookies, storage and cache, keeping the container. */
  clearData: (id: string) => Promise<boolean>
  onChanged: (callback: () => void) => () => void
}

export const FORCA_BROWSER_CONTAINER_CHANNELS = {
  list: 'fleet:browserContainers:list',
  create: 'fleet:browserContainers:create',
  update: 'fleet:browserContainers:update',
  remove: 'fleet:browserContainers:remove',
  clearData: 'fleet:browserContainers:clearData',
  changed: 'fleet:browserContainers:changed'
} as const

export const DEFAULT_CONTAINER_LOOKS: readonly ForcaContainerLook[] = [
  { name: 'Personal', color: '#0ea5e9', icon: '🏠' },
  { name: 'Work', color: '#ea580c', icon: '💼' },
  { name: 'Banking', color: '#16a34a', icon: '🏦' },
  { name: 'Shopping', color: '#db2777', icon: '🛒' }
]

export const MAX_CONTAINERS_PER_PROFILE = 40
const MAX_NAME_LENGTH = 40
const MAX_ICON_LENGTH = 8
const MAX_ID_LENGTH = 128
const HEX_COLOR = /^#[0-9a-f]{6}$/i

function field(record: object, key: string): unknown {
  return Object.entries(record).find(([name]) => name === key)?.[1]
}

function shortString(value: unknown, max: number): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  // eslint-disable-next-line no-control-regex
  return trimmed.length > 0 && trimmed.length <= max && !/[\u0000-\u001f\u007f]/.test(trimmed)
    ? trimmed
    : null
}

/** A typed or stored look, safe to save and render; null when the name or color is unusable. */
export function normalizeContainerLook(value: unknown): ForcaContainerLook | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const name = shortString(field(value, 'name'), MAX_NAME_LENGTH)
  const color = field(value, 'color')
  if (!name || typeof color !== 'string' || !HEX_COLOR.test(color)) {
    return null
  }
  return { name, color, icon: shortString(field(value, 'icon'), MAX_ICON_LENGTH) ?? '' }
}

/** Reads the saved list, dropping malformed and duplicate entries so a bad write never breaks tabs. */
export function parseContainerList(raw: unknown): ForcaContainer[] {
  const entries =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? field(raw, 'containers') : null
  if (!Array.isArray(entries)) {
    return []
  }
  const seen = new Set<string>()
  const containers: ForcaContainer[] = []
  for (const entry of entries) {
    const look = normalizeContainerLook(entry)
    const id =
      entry && typeof entry === 'object' ? shortString(field(entry, 'id'), MAX_ID_LENGTH) : null
    const parentProfileId =
      entry && typeof entry === 'object'
        ? shortString(field(entry, 'parentProfileId'), MAX_ID_LENGTH)
        : null
    if (!look || !id || !parentProfileId || id === parentProfileId || seen.has(id)) {
      continue
    }
    seen.add(id)
    containers.push({ id, parentProfileId, ...look })
  }
  // A container is never itself a parent: that would chain jars the UI cannot show.
  return containers.filter((container) => !seen.has(container.parentProfileId))
}
