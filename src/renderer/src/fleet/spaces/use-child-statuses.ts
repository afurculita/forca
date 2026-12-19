// Forca fork: every child row's word and finishing button, and the reads that keep them fresh
// (fleet/plans/child-workspaces.md, step 2).
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectWorktreeCardReviewState } from '@/components/sidebar/workspace-card/review/worktree-card-review-resolution'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { isWaitingForYou } from './spaces-model'
import type { Lineage } from './SpaceLineageSection'
import {
  childStatus,
  finishSummary,
  type ChildChat,
  type ChildKind,
  type ChildPr,
  type ChildStatus
} from './child-finish'
import { refreshChildStates, useChildStates } from './child-state-store'

export function chatState(chats: readonly DashboardAgentRow[]): ChildChat {
  return chats.some((row) => isWaitingForYou(row.state))
    ? 'waiting'
    : chats.some((row) => row.state === 'working')
      ? 'working'
      : null
}

const PR_KEYS = ['repos', 'prCache', 'hostedReviewCache', 'settings'] as const

const toKind = (text: string | undefined): ChildKind =>
  text === 'repo' || text === 'folder' ? text : 'branch'

const toPr = (text: string | undefined): ChildPr =>
  text === 'open' || text === 'closed' || text === 'merged' || text === 'draft' ? text : null

/** Each child's place and, for a child in another repo, its PR state, as one stable string. */
function useKindsAndPrs(
  ids: readonly string[],
  lineage: Lineage
): ReadonlyMap<string, { kind: ChildKind; pr: ChildPr }> {
  const pick = useCallback(
    (state: Pick<AppState, (typeof PR_KEYS)[number]>) =>
      ids
        .map((id) => {
          const worktree = lineage.worktrees.get(id)
          const repo = state.repos.find((entry) => entry.id === worktree?.repoId)
          const parentRepoId = lineage.worktrees.get(lineage.parentById.get(id) ?? '')?.repoId
          const kind: ChildKind =
            repo?.kind === 'folder'
              ? 'folder'
              : worktree && parentRepoId && worktree.repoId !== parentRepoId
                ? 'repo'
                : 'branch'
          const pr =
            kind === 'repo' && worktree
              ? selectWorktreeCardReviewState(state, worktree, repo)
              : null
          return `${id}\t${kind}\t${pr ?? ''}`
        })
        .join('\n'),
    [ids, lineage]
  )
  const key = useAppStoreFields(PR_KEYS, pick)
  return useMemo(() => {
    const map = new Map<string, { kind: ChildKind; pr: ChildPr }>()
    for (const line of key ? key.split('\n') : []) {
      const [id, kind, pr] = line.split('\t')
      map.set(id, { kind: toKind(kind), pr: toPr(pr) })
    }
    return map
  }, [key])
}

/** The parent rows' chips: per parent, children with something to finish and whether one needs you. */
export const useParentFinish = create<{ byParent: Record<string, string> }>(() => ({
  byParent: {}
}))

/** The parent row's chip, read where the parent row draws. */
export function parentFinishOf(value: string | undefined): { count: number; waiting: boolean } {
  const [count, waiting] = (value ?? '0:0').split(':')
  return { count: Number(count) || 0, waiting: waiting === '1' }
}

/**
 * Each child's word and finishing button. The sidebar list publishes the parents' chips; a child's
 * own pane head reads just its one child and passes `publishChips: false`, so it never overwrites
 * a parent's count with a part of it.
 */
export function useChildStatuses(
  ids: readonly string[],
  lineage: Lineage,
  chatsOf: (worktreeId: string) => readonly DashboardAgentRow[],
  publishChips = true
): ReadonlyMap<string, ChildStatus> {
  const places = useKindsAndPrs(ids, lineage)
  const states = useChildStates((state) => state.states)
  const statuses = useMemo(() => {
    const map = new Map<string, ChildStatus>()
    for (const id of ids) {
      const chats = chatsOf(id)
      const place = places.get(id) ?? { kind: 'branch' as const, pr: null }
      map.set(id, {
        ...childStatus({
          kind: place.kind,
          pr: place.pr,
          chat: chatState(chats),
          hasChats: chats.length > 0,
          git: states[id]
        }),
        kind: place.kind
      })
    }
    return map
  }, [ids, places, states, chatsOf])

  // Read git again when the children change, when an agent starts or ends a turn, and on focus.
  const idsKey = ids.join(',')
  const busyKey = ids.filter((id) => chatState(chatsOf(id)) !== null).join(',')
  const idsRef = useRef(ids)
  // Declared first, so the reads below see this render's children.
  useEffect(() => {
    idsRef.current = ids
  }, [ids])
  useEffect(() => {
    const now = idsRef.current
    if (now.length === 0) {
      return
    }
    void refreshChildStates(now)
  }, [idsKey, busyKey])
  useEffect(() => {
    // A child in another repo shows its PR; ask for it, since its own card may be off screen.
    const store = useAppStore.getState()
    for (const id of idsRef.current) {
      if (places.get(id)?.kind === 'repo') {
        store.enqueueGitHubPRRefresh(id, 'visible')
      }
    }
  }, [idsKey, places])
  useEffect(() => {
    const onFocus = (): void => {
      void refreshChildStates(idsRef.current)
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  // Publish each parent's chip for its row in the folders list.
  const chips = useMemo(() => {
    const byParent: Record<string, string> = {}
    for (const id of ids) {
      const parent = lineage.parentById.get(id)
      const status = statuses.get(id)
      if (!parent || !status) {
        continue
      }
      const summary = finishSummary([status])
      const [count, waiting] = (byParent[parent] ?? '0:0').split(':')
      byParent[parent] =
        `${Number(count) + summary.count}:${waiting === '1' || summary.waiting ? 1 : 0}`
    }
    return byParent
  }, [ids, lineage, statuses])
  const published = useRef<readonly string[]>([])
  useEffect(() => {
    if (!publishChips) {
      return
    }
    // A parent that lost its last child goes back to no chip.
    const cleared = Object.fromEntries(
      published.current.filter((id) => !(id in chips)).map((id) => [id, '0:0'])
    )
    published.current = Object.keys(chips)
    useParentFinish.setState((current) => ({
      byParent: { ...current.byParent, ...cleared, ...chips }
    }))
  }, [chips, publishChips])
  return statuses
}
