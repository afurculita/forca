// Forca fork: params for `fleetWorktreeMerge.intoParent` (fleet/plans/chat-worktrees.md, phase 3).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const FleetWorktreeMergeParams = lazyZodSchema(() =>
  z.object({
    childPath: z.string().min(1).max(4096),
    parentPath: z.string().min(1).max(4096)
  })
)
