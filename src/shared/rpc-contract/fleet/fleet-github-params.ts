// Forca fork: params for the `fleetGitHub.*` methods behind the right-sidebar GitHub tab
// (fleet/plans/github-sidebar.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { RepoSelector } from '../github/github-repo-target-params'

const RepoRead = () => RepoSelector.extend({ wakeWslDistro: z.boolean().optional() })

export const FleetGitHubRepoParams = lazyZodSchema(RepoRead)

export const FleetGitHubSectionParams = lazyZodSchema(() =>
  RepoRead().extend({
    section: z.enum(['runs', 'branches', 'releases', 'deployments', 'alerts'])
  })
)

export const FleetGitHubRunParams = lazyZodSchema(() =>
  RepoRead().extend({ runId: z.number().int().positive() })
)

export const FleetGitHubRerunParams = lazyZodSchema(() =>
  RepoRead().extend({ runId: z.number().int().positive(), failedOnly: z.boolean().optional() })
)

export const FleetGitHubFailureParams = lazyZodSchema(() =>
  RepoRead().extend({ runId: z.number().int().positive(), withLogs: z.boolean().optional() })
)
