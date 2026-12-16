// Forca fork: runtime methods that merge a chat worktree into its parent worktree
// (fleet/plans/chat-worktrees.md, phase 3).
import { defineMethod, notShared } from '../../core'
import { FleetWorktreeMergeParams } from '../../../../../shared/rpc-contract/fleet/fleet-worktree-merge-params'
import {
  mergeWorktreeIntoParent,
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
  })
]
