// Forca fork (FOR-546): the Roadmap's Board / List switch and its filters, saved per project.
import { useState } from 'react'
import type { BoardFilter, ListFilter } from './roadmap-model'

export type RoadmapLayout = 'board' | 'list'

export type RoadmapPrefs = { layout: RoadmapLayout; board: BoardFilter; list: ListFilter }

const DEFAULT: RoadmapPrefs = { layout: 'board', board: 'all', list: 'open' }

const storageKey = (projectId: string) => `forca.tasksTab.roadmap.${projectId}`

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((entry) => entry === value) ?? fallback
}

function read(projectId: string): RoadmapPrefs {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey(projectId)) ?? 'null')
    const saved = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
    return {
      layout: pick(saved.layout, ['board', 'list'], DEFAULT.layout),
      board: pick(saved.board, ['all', 'decisions', 'drafts'], DEFAULT.board),
      list: pick(saved.list, ['open', 'done', 'drafts'], DEFAULT.list)
    }
  } catch {
    return DEFAULT
  }
}

export function useRoadmapPrefs(
  projectId: string
): [RoadmapPrefs, (change: Partial<RoadmapPrefs>) => void] {
  const [prefs, setPrefs] = useState(() => read(projectId))
  const update = (change: Partial<RoadmapPrefs>): void => {
    const next = { ...prefs, ...change }
    setPrefs(next)
    try {
      localStorage.setItem(storageKey(projectId), JSON.stringify(next))
    } catch {
      // A full or blocked storage keeps the choice for this session only.
    }
  }
  return [prefs, update]
}
