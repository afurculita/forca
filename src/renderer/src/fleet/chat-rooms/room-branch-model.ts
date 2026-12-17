import type { LooseTaken } from './loose-tree-model'
import {
  tabParent,
  workspaceOwners,
  type ChatKey,
  type TabOwnerLink,
  type TabOwnersByWorkspace,
  type WorkspaceTabOwners
} from './tab-owner-model'

/**
 * Forca fork (fleet/plans/room-tree.md, step 7): ⇱ moves a view and everything opened from it out
 * of its room. The branch becomes a room of its own with no chat yet, kept as loose links.
 */

/** A view and the chat's views under it, parents first; empty when the chat does not own it. */
export function chatBranch(owners: WorkspaceTabOwners, chat: ChatKey, tabId: string): string[] {
  if (owners.links[tabId]?.chat !== chat) {
    return []
  }
  const branch = [tabId]
  const inBranch = new Set(branch)
  const byOpenTime = Object.entries(owners.links)
    .filter(([, link]) => link.chat === chat)
    .sort(([, a], [, b]) => a.at - b.at)
  for (let index = 0; index < branch.length; index++) {
    const parent = branch[index]
    for (const [id] of byOpenTime) {
      if (!inBranch.has(id) && tabParent(owners, id) === parent) {
        inBranch.add(id)
        branch.push(id)
      }
    }
  }
  return branch
}

/** The loose links that keep the branch's shape once it leaves the chat; its top has none. */
export function branchLooseLinks(
  owners: WorkspaceTabOwners,
  branch: readonly string[]
): LooseTaken[] {
  return branch.slice(1).flatMap((id) => {
    const link = owners.links[id]
    const from = tabParent(owners, id)
    return link && from ? [{ tabId: id, from, at: link.at }] : []
  })
}

/** The branch's links as they were, to put back on Undo. */
export function branchLinks(
  owners: WorkspaceTabOwners,
  branch: readonly string[]
): { tabId: string; link: TabOwnerLink }[] {
  return branch.flatMap((id) => {
    const link = owners.links[id]
    return link ? [{ tabId: id, link }] : []
  })
}

/** Takes the whole branch out of its chat at once; its views stay open with no owner. */
export function releaseBranch(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  branch: readonly string[]
): TabOwnersByWorkspace {
  const current = workspaceOwners(state, worktreeId)
  const gone = new Set(branch.filter((id) => Object.hasOwn(current.links, id)))
  if (gone.size === 0) {
    return state
  }
  const links = Object.fromEntries(Object.entries(current.links).filter(([id]) => !gone.has(id)))
  return { ...state, [worktreeId]: { ...current, links } }
}
