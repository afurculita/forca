import { create } from 'zustand'
import { readLocalJson, writeLocalJson } from './local-json'

export type FleetNewTabSectionId = 'workspace' | 'pins' | 'tabs' | 'suggested'
/** Sections, and the parts inside them that can be hidden on their own. */
export type FleetNewTabPart = FleetNewTabSectionId | 'agentLinks' | 'projectLinks' | 'closed'
export type FleetNewTabTileCount = 4 | 8 | 12

export type FleetNewTabConfig = {
  order: FleetNewTabSectionId[]
  hidden: FleetNewTabPart[]
  tiles: FleetNewTabTileCount
}

export const NEW_TAB_SECTIONS: readonly FleetNewTabSectionId[] = [
  'workspace',
  'pins',
  'tabs',
  'suggested'
]
const PARTS: readonly FleetNewTabPart[] = [
  ...NEW_TAB_SECTIONS,
  'agentLinks',
  'projectLinks',
  'closed'
]
export const TILE_COUNTS: readonly FleetNewTabTileCount[] = [4, 8, 12]

export const DEFAULT_NEW_TAB_CONFIG: FleetNewTabConfig = {
  order: [...NEW_TAB_SECTIONS],
  hidden: [],
  tiles: 8
}

export function isShown(config: FleetNewTabConfig, part: FleetNewTabPart): boolean {
  return !config.hidden.includes(part)
}

export function setShown(
  config: FleetNewTabConfig,
  part: FleetNewTabPart,
  shown: boolean
): FleetNewTabConfig {
  const hidden = config.hidden.filter((item) => item !== part)
  return { ...config, hidden: shown ? hidden : [...hidden, part] }
}

export function moveSection(
  config: FleetNewTabConfig,
  id: FleetNewTabSectionId,
  delta: -1 | 1
): FleetNewTabConfig {
  const from = config.order.indexOf(id)
  const to = from + delta
  if (from === -1 || to < 0 || to >= config.order.length) {
    return config
  }
  const order = [...config.order]
  order.splice(from, 1)
  order.splice(to, 0, id)
  return { ...config, order }
}

/** Saved data with unknown or missing sections still yields every section exactly once. */
export function parseNewTabConfig(value: unknown): FleetNewTabConfig {
  if (!value || typeof value !== 'object') {
    return DEFAULT_NEW_TAB_CONFIG
  }
  const savedOrder = 'order' in value && Array.isArray(value.order) ? value.order : []
  const order = savedOrder.filter(
    (id, index): id is FleetNewTabSectionId =>
      NEW_TAB_SECTIONS.some((known) => known === id) && savedOrder.indexOf(id) === index
  )
  for (const id of NEW_TAB_SECTIONS) {
    if (!order.includes(id)) {
      order.push(id)
    }
  }
  const savedHidden = 'hidden' in value && Array.isArray(value.hidden) ? value.hidden : []
  const hidden = PARTS.filter((part) => savedHidden.includes(part))
  const savedTiles = 'tiles' in value ? value.tiles : undefined
  const tiles = TILE_COUNTS.find((count) => count === savedTiles) ?? DEFAULT_NEW_TAB_CONFIG.tiles
  return { order, hidden, tiles }
}

const STORAGE_KEY = 'forca.browserNewTab.config.v1'

type ConfigState = {
  config: FleetNewTabConfig
  update: (change: (config: FleetNewTabConfig) => FleetNewTabConfig) => void
}

/** Saved for all projects, like the mockup's "Saved for all projects." note says. */
export const useFleetNewTabConfig = create<ConfigState>((set) => ({
  config: parseNewTabConfig(readLocalJson(STORAGE_KEY)),
  update: (change) =>
    set((state) => {
      const config = change(state.config)
      writeLocalJson(STORAGE_KEY, config)
      return { config }
    })
}))
