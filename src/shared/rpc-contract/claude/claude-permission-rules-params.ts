import * as z from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  CLAUDE_PERMISSION_LISTS,
  CLAUDE_PERMISSION_SCOPES
} from '../../claude/permission-rules/claude-permission-rules'

const MAX_RULE_LENGTH = 4096

/** `repo` names the project for the project scopes, by its id on the host that owns it. */
export const ClaudePermissionRulesTarget = lazyZodSchema(() =>
  z
    .object({
      scope: z.enum(CLAUDE_PERMISSION_SCOPES),
      repo: z.string().min(1).max(4096).optional()
    })
    .strict()
    .refine((value) => value.scope === 'user' || value.repo !== undefined, {
      message: 'A project scope needs a repo'
    })
)

export const ClaudePermissionRulesChange = lazyZodSchema(() =>
  z
    .object({
      scope: z.enum(CLAUDE_PERMISSION_SCOPES),
      repo: z.string().min(1).max(4096).optional(),
      list: z.enum(CLAUDE_PERMISSION_LISTS),
      action: z.enum(['add', 'remove']),
      rule: z.string().max(MAX_RULE_LENGTH)
    })
    .strict()
    .refine((value) => value.scope === 'user' || value.repo !== undefined, {
      message: 'A project scope needs a repo'
    })
)
