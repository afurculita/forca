import { create } from 'zustand'
import { useAppStore } from '@/store'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { MAX_FAKES, parseFake, type FakeResponse } from '../../../../../shared/fleet/tab-fakes'
import { setTabNetwork } from './tab-network-store'
import type { FleetTabNetwork } from '../../../../../shared/fleet/tab-network'

// Forca fork (LOCAL-274): fake answers are saved per project (the page's repo), so every tab of
// that project can turn them on. Turning one on is per tab and lasts until Forca quits, like the
// tab's other network settings. Saved in this window's localStorage.

const STORAGE_KEY = 'forca.fakeResponses.v1'

type SavedFakes = Record<string, FakeResponse[]>

function load(): SavedFakes {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (typeof parsed !== 'object' || parsed === null) {
      return {}
    }
    const saved: SavedFakes = {}
    for (const [project, list] of Object.entries(parsed)) {
      if (Array.isArray(list)) {
        saved[project] = list.flatMap((item) => parseFake(item) ?? [])
      }
    }
    return saved
  } catch {
    return {}
  }
}

const useSavedFakes = create<{ byProject: SavedFakes }>(() => ({ byProject: load() }))

function store(byProject: SavedFakes): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(byProject))
  } catch {
    // Full storage: keep the change for this session only.
    useSavedFakes.setState({ byProject })
    return false
  }
  useSavedFakes.setState({ byProject })
  return true
}

const NONE: FakeResponse[] = []

/** The workspace a browser page belongs to, or null for an unknown page. */
export function pageWorktreeId(browserPageId: string): string | null {
  // Only when a dialog opens or an action runs, never while drawing.
  for (const pages of Object.values(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === browserPageId)
    if (page) {
      return page.worktreeId
    }
  }
  return null
}

/** The project a browser page belongs to: its workspace's repo. */
export function pageProjectId(browserPageId: string): string | null {
  const worktreeId = pageWorktreeId(browserPageId)
  return worktreeId ? getRepoIdFromWorktreeId(worktreeId) : null
}

export function useProjectFakes(projectId: string | null): FakeResponse[] {
  return useSavedFakes((state) => (projectId ? (state.byProject[projectId] ?? NONE) : NONE))
}

/** Adds or replaces (by id) a project's fake; false when the list is full. */
export function saveProjectFake(projectId: string, fake: FakeResponse): boolean {
  const byProject = useSavedFakes.getState().byProject
  const list = byProject[projectId] ?? []
  const replaced = list.some((other) => other.id === fake.id)
  if (!replaced && list.length >= MAX_FAKES) {
    return false
  }
  const next = replaced
    ? list.map((other) => (other.id === fake.id ? fake : other))
    : [...list, fake]
  store({ ...byProject, [projectId]: next })
  return true
}

export function removeProjectFake(projectId: string, id: string): void {
  const byProject = useSavedFakes.getState().byProject
  store({
    ...byProject,
    [projectId]: (byProject[projectId] ?? []).filter((fake) => fake.id !== id)
  })
}

/** Turns `fake` on (its newest copy) or off in one tab. */
export function setFakeOn(
  browserPageId: string,
  settings: FleetTabNetwork,
  fake: FakeResponse,
  on: boolean
): Promise<boolean> {
  const others = settings.fakes.filter((other) => other.id !== fake.id)
  return setTabNetwork(browserPageId, { fakes: on ? [...others, fake] : others })
}
