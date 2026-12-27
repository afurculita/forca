// Forca fork: runtime methods that merge a chat worktree into its parent worktree
// (fleet/plans/chat-worktrees.md, phase 3).
import { defineMethod, notShared } from '../../core'
import {
  FleetChildStateParams,
  FleetCommitAllParams,
  FleetDropBranchParams,
  FleetWorktreeMergeParams
} from '../../../../../shared/rpc-contract/fleet/fleet-worktree-merge-params'
import { childGitStates } from '../../../../fleet/chat-worktrees/child-git-state'
import {
  commitAllIn,
  dropChildBranch,
  mergeWorktreeIntoParent,
  previewWorktreeMerge
} from '../../../../fleet/chat-worktrees/merge-into-parent'

export const FLEET_WORKTREE_MERGE_METHODS = [
  defineMethod({
    name: 'fleetWorktreeMerge.intoParent',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetWorktreeMergeParams,
    handler: async (request) => mergeWorktreeIntoParent(request)
  }),
  // What a merge would bring, for the merge preview (fleet/plans/child-workspaces.md, step 3).
  defineMethod({
    name: 'fleetWorktreeMerge.preview',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetWorktreeMergeParams,
    handler: async (request) => previewWorktreeMerge(request)
  }),
  // Each child's commits and uncommitted files, for the child rows (fleet/plans/child-workspaces.md).
  defineMethod({
    name: 'fleetWorktreeMerge.childState',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetChildStateParams,
    handler: async (request) => ({ states: await childGitStates(request.children) })
  }),
  // Cleaning up after a child (fleet/plans/child-workspaces.md, step 4).
  defineMethod({
    name: 'fleetWorktreeMerge.dropBranch',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetDropBranchParams,
    handler: async (request) => dropChildBranch(request)
  }),
  defineMethod({
    name: 'fleetWorktreeMerge.commitAll',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCommitAllParams,
    handler: async (request) => commitAllIn(request)
  })
]
