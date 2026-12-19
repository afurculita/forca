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
  previewWorktreeMerge,
  worktreeIsPristine
} from '../../../../fleet/chat-worktrees/merge-into-parent'

export const FLEET_WORKTREE_MERGE_METHODS = [
  defineMethod({
    name: 'fleetWorktreeMerge.intoParent',
    ...notShared('workspace'),
    params: FleetWorktreeMergeParams,
    handler: async (request) => mergeWorktreeIntoParent(request)
  }),
  defineMethod({
    name: 'fleetWorktreeMerge.isPristine',
    ...notShared('workspace'),
    params: FleetWorktreeMergeParams,
    handler: async (request) => ({ pristine: await worktreeIsPristine(request) })
  }),
  // What a merge would bring, for the merge preview (fleet/plans/child-workspaces.md, step 3).
  defineMethod({
    name: 'fleetWorktreeMerge.preview',
    ...notShared('workspace'),
    params: FleetWorktreeMergeParams,
    handler: async (request) => previewWorktreeMerge(request)
  }),
  // Each child's commits and uncommitted files, for the child rows (fleet/plans/child-workspaces.md).
  defineMethod({
    name: 'fleetWorktreeMerge.childState',
    ...notShared('workspace'),
    params: FleetChildStateParams,
    handler: async (request) => ({ states: await childGitStates(request.children) })
  }),
  // Cleaning up after a child (fleet/plans/child-workspaces.md, step 4).
  defineMethod({
    name: 'fleetWorktreeMerge.dropBranch',
    ...notShared('workspace'),
    params: FleetDropBranchParams,
    handler: async (request) => dropChildBranch(request)
  }),
  defineMethod({
    name: 'fleetWorktreeMerge.commitAll',
    ...notShared('workspace'),
    params: FleetCommitAllParams,
    handler: async (request) => commitAllIn(request)
  })
]
