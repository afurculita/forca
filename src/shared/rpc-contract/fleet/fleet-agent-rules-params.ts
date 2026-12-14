// Forca fork: params for the `agentRules.*` runtime methods (fleet/plans/agent-rules-sandbox.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { AGENT_RULE_LISTS, AGENT_RULE_SCOPES } from '../../fleet/agent-rules/agent-rules-types'

const MAX_RULE_LENGTH = 4096

/** `repo` names the project for the project scope, by its id on the host that owns it. */
const target = () => ({
  scope: z.enum(AGENT_RULE_SCOPES),
  repo: z.string().min(1).max(4096).optional()
})

const needsRepo = (value: { scope: string; repo?: string }) =>
  value.scope === 'all' || value.repo !== undefined

export const AgentRulesTarget = lazyZodSchema(() =>
  z.object(target()).strict().refine(needsRepo, { message: 'A project scope needs a repo' })
)

export const AgentRulesChange = lazyZodSchema(() =>
  z
    .object({
      ...target(),
      list: z.enum(AGENT_RULE_LISTS),
      action: z.enum(['add', 'remove']),
      rule: z.string().max(MAX_RULE_LENGTH)
    })
    .strict()
    .refine(needsRepo, { message: 'A project scope needs a repo' })
)

/** Forca fork: the agent sandbox switch on this host (phase 2). */
export const AgentSandboxRead = lazyZodSchema(() => z.object({}).strict())

export const AgentSandboxSet = lazyZodSchema(() => z.object({ enabled: z.boolean() }).strict())

/** "Run outside the sandbox once" for one chat's next agent start. */
export const AgentSandboxPass = lazyZodSchema(() =>
  z.object({ sessionId: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/) }).strict()
)

/** Forca fork: "Limit websites" for sandboxed agents on this host (phase 2, step 5). */
export const AgentNetworkLimitSet = lazyZodSchema(() =>
  z.object({ limitNetwork: z.boolean() }).strict()
)

/** One website added to or removed from all projects' list or one project's. */
export const AgentNetworkSiteChange = lazyZodSchema(() =>
  z
    .object({
      ...target(),
      action: z.enum(['add', 'remove']),
      site: z.string().min(1).max(300)
    })
    .strict()
    .refine(needsRepo, { message: 'A project scope needs a repo' })
)

/** "Allow this site" from a chat's blocked-site line. */
export const AgentNetworkAllowSite = lazyZodSchema(() =>
  z
    .object({
      sessionId: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
      host: z.string().regex(/^[a-z0-9.:-]{1,253}$/)
    })
    .strict()
)
