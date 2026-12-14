// Forca fork: params for `fleetSubagentSummary.summarize` (the subagent cards' Haiku line).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  SUBAGENT_SUMMARY_MESSAGE_CHARS,
  SUBAGENT_SUMMARY_TITLE_CHARS,
  SUBAGENT_SUMMARY_TOOL_CHARS
} from '../../fleet/subagent-summary/subagent-summary-prompt'

export const FleetSubagentSummarizeParams = lazyZodSchema(() =>
  z.object({
    agentId: z.string().min(1).max(500),
    title: z.string().max(SUBAGENT_SUMMARY_TITLE_CHARS),
    state: z.string().min(1).max(40),
    tool: z.string().max(SUBAGENT_SUMMARY_TOOL_CHARS).optional(),
    message: z.string().min(1).max(SUBAGENT_SUMMARY_MESSAGE_CHARS)
  })
)
