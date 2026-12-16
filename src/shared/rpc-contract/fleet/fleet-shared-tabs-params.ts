// Forca fork: params for `fleetSharedTabs.setReadOnlyTerminals` (fleet/plans/shared-tabs.md, step 4).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

/** The terminals shared with every room of a workspace that agents may only read, by PTY id. */
export const FleetSharedTabsReadOnlyParams = lazyZodSchema(() =>
  z.object({
    worktreeId: z.string().min(1).max(500),
    ptyIds: z.array(z.string().min(1).max(200)).max(500)
  })
)
