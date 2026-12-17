// Forca fork: one "Find icons" run: which projects it looks at, what it found, and what the user
// picked. A few projects are looked at at a time; a project that fails just shows nothing found.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { RepoIcon } from '../../../../../shared/repository/appearance/repo-icon'
import { getRepoExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import { mapWithConcurrency } from '../../../../../shared/concurrency/map-with-concurrency'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  demoteSharedAvatars,
  findProjectIcons,
  projectsToScan,
  type IconSuggestion,
  type ProjectIconFindings
} from './icon-candidates'
import { repoIconFinderDeps } from './icon-repo-deps'

/** Projects looked at together: each may start one Claude CLI run. */
const PROJECTS_AT_ONCE = 3

export type IconFinderRow = {
  repo: Repo
  /** Undefined while the project is waiting or being looked at. */
  findings?: ProjectIconFindings
  looking: boolean
}

/** The user's choice for a project: a suggestion's `iconKey`, or `KEEP` for the mark it has now. */
type IconChoice = string
export const KEEP = 'keep'

export function iconKey(icon: RepoIcon): string {
  return JSON.stringify(icon)
}

export type IconFinder = {
  rows: IconFinderRow[]
  /** Suggestions per project in the order shown; the first is picked by default. */
  ordered: ReadonlyMap<string, IconSuggestion[]>
  done: number
  picked: (repoId: string) => IconSuggestion | null
  pick: (repoId: string, choice: IconChoice) => void
  chosen: { repo: Repo; icon: RepoIcon }[]
  apply: () => Promise<number>
}

/** Mount it only while the review is open: unmounting stops starting new projects. */
export function useIconFinder(includeWithIcons: boolean, only?: string): IconFinder {
  const repos = useAppStoreKey('repos')
  const [findings, setFindings] = useState<ReadonlyMap<string, ProjectIconFindings>>(new Map())
  const [looking, setLooking] = useState<ReadonlySet<string>>(new Set())
  const [picks, setPicks] = useState<ReadonlyMap<string, IconChoice>>(new Map())
  const runRef = useRef(0)
  // Results last while the dialog is open, so the toggle never looks at a project twice.
  const cacheRef = useRef(new Map<string, ProjectIconFindings>())

  // Frozen when the run starts: applying icons must not drop rows out from under the user.
  const [targets, setTargets] = useState<Repo[]>([])
  useEffect(() => {
    const run = ++runRef.current
    const list = projectsToScan(useAppStore.getState().repos, includeWithIcons || !!only).filter(
      (repo) => !only || repo.id === only
    )
    setTargets(list)
    setFindings(new Map(cacheRef.current))
    const current = (): boolean => runRef.current === run
    void mapWithConcurrency(
      list.filter((repo) => !cacheRef.current.has(repo.id)),
      PROJECTS_AT_ONCE,
      async (repo) => {
        if (!current()) {
          return
        }
        setLooking((previous) => new Set(previous).add(repo.id))
        const found = await findProjectIcons(repoIconFinderDeps(repo))
        cacheRef.current.set(repo.id, found)
        if (!current()) {
          return
        }
        setLooking((previous) => {
          const next = new Set(previous)
          next.delete(repo.id)
          return next
        })
        setFindings((previous) => new Map(previous).set(repo.id, found))
      }
    )
    return () => {
      runRef.current += 1
    }
  }, [includeWithIcons, only])

  const rows = useMemo(
    () =>
      targets.map((target) => ({
        // The newest copy of the project, so a name or colour change shows at once.
        repo: repos.find((repo) => repo.id === target.id) ?? target,
        findings: findings.get(target.id),
        looking: looking.has(target.id)
      })),
    [targets, repos, findings, looking]
  )
  const ordered = useMemo(
    () =>
      demoteSharedAvatars(
        new Map(
          [...findings]
            .filter(([id]) => targets.some((target) => target.id === id))
            .map(([id, found]) => [id, found.suggestions])
        )
      ),
    [findings, targets]
  )
  const picked = (repoId: string): IconSuggestion | null => {
    const suggestions = ordered.get(repoId) ?? []
    const choice = picks.get(repoId)
    if (choice === KEEP) {
      return null
    }
    return suggestions.find((s) => iconKey(s.icon) === choice) ?? suggestions[0] ?? null
  }
  const chosen = rows.flatMap((row) => {
    const suggestion = picked(row.repo.id)
    return suggestion ? [{ repo: row.repo, icon: suggestion.icon }] : []
  })
  return {
    rows,
    ordered,
    done: rows.filter((row) => row.findings).length,
    picked,
    pick: (repoId, choice) => setPicks((previous) => new Map(previous).set(repoId, choice)),
    chosen,
    // The same save as the project's icon picker in Settings.
    apply: async () => {
      const saved = await Promise.all(
        chosen.map(({ repo, icon }) =>
          useAppStore
            .getState()
            .updateRepo(repo.id, { repoIcon: icon }, { hostId: getRepoExecutionHostId(repo) })
        )
      )
      return saved.filter(Boolean).length
    }
  }
}
