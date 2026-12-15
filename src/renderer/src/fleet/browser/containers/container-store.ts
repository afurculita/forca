import { useMemo } from 'react'
import { create } from 'zustand'
import type { ForcaContainerView } from '../../../../../shared/fleet/browser-containers'

const STORAGE_KEY = 'forca.browserContainers.v1'

/** How a container tab shows its color in the tab strip. */
export type ContainerIndicator = 'line' | 'tint' | 'dot'

export const CONTAINER_INDICATORS: readonly ContainerIndicator[] = ['line', 'tint', 'dot']

type ContainerStore = {
  /** This computer's containers, from main; empty in the web client and official builds. */
  containers: ForcaContainerView[]
  indicator: ContainerIndicator
  setContainers: (containers: ForcaContainerView[]) => void
  setIndicator: (indicator: ContainerIndicator) => void
}

function loadIndicator(): ContainerIndicator {
  try {
    const saved: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null')
    const value =
      saved && typeof saved === 'object' && 'indicator' in saved ? saved.indicator : null
    return value === 'tint' || value === 'dot' ? value : 'line'
  } catch {
    return 'line'
  }
}

export const useForcaContainers = create<ContainerStore>((set) => ({
  containers: [],
  indicator: loadIndicator(),
  setContainers: (containers) => set({ containers }),
  setIndicator: (indicator) => {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ indicator }))
    } catch {
      // A full or blocked localStorage keeps the choice for this window only.
    }
    set({ indicator })
  }
}))

export async function refreshContainers(): Promise<void> {
  const api = window.api.fleet?.browserContainers
  if (api) {
    useForcaContainers.getState().setContainers(await api.list())
  }
}

export function containerById(id: string | null | undefined): ForcaContainerView | null {
  return id ? (useForcaContainers.getState().containers.find((c) => c.id === id) ?? null) : null
}

export function useContainer(id: string | null | undefined): ForcaContainerView | null {
  return useForcaContainers((state) =>
    id ? (state.containers.find((container) => container.id === id) ?? null) : null
  )
}

export function useContainersOf(parentProfileId: string): ForcaContainerView[] {
  const containers = useForcaContainers((state) => state.containers)
  return containers.filter((container) => container.parentProfileId === parentProfileId)
}

/** Ids of every container's storage profile: profile lists hide these. */
export function useContainerIds(): ReadonlySet<string> {
  const containers = useForcaContainers((state) => state.containers)
  return useMemo(() => new Set(containers.map((container) => container.id)), [containers])
}

export function withoutContainers<T extends { id: string }>(
  profiles: readonly T[],
  containerIds: ReadonlySet<string>
): T[] {
  return profiles.filter((profile) => !containerIds.has(profile.id))
}
