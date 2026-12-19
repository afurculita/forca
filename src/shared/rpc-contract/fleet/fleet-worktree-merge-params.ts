// Forca fork: params for `fleetWorktreeMerge.intoParent` (fleet/plans/chat-worktrees.md, phase 3).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const FleetWorktreeMergeParams = lazyZodSchema(() =>
  z.object({
    childPath: z.string().min(1).max(4096),
    parentPath: z.string().min(1).max(4096),
    // "Commit and merge": the message the child's uncommitted files are committed with first.
    commitMessage: z.string().min(1).max(500).optional()
  })
)

// `fleetWorktreeMerge.childState`: each child's commits and edits, for the child rows
// (fleet/plans/child-workspaces.md, step 2).
export const FleetChildStateParams = lazyZodSchema(() =>
  z.object({
    children: z
      .array(
        z.object({
          id: z.string().min(1).max(512),
          path: z.string().min(1).max(4096),
          parentPath: z.string().min(1).max(4096).optional(),
          baseRef: z.string().min(1).max(512).optional()
        })
      )
      .max(40)
  })
)

// `fleetWorktreeMerge.dropBranch`: a child's branch after its worktree is removed (step 4).
export const FleetDropBranchParams = lazyZodSchema(() =>
  z.object({
    repoPath: z.string().min(1).max(4096),
    branch: z.string().min(1).max(512),
    into: z.string().min(1).max(512).optional(),
    force: z.boolean().optional()
  })
)

// `fleetWorktreeMerge.commitAll`: "Commit and create PR" for a child in another repo (step 4).
export const FleetCommitAllParams = lazyZodSchema(() =>
  z.object({
    path: z.string().min(1).max(4096),
    message: z.string().min(1).max(500)
  })
)
