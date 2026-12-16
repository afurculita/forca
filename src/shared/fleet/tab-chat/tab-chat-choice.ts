// Forca fork: the agent and model the floating tab chat uses (fleet/plans/tab-chat.md, step 6).
// One saved choice, picked with the chat page's picker: quick answers use its agent, model and
// effort; "Let it act" and "Hand to agent" start the room's agent with all of it.
import type { TuiAgent } from '../../agent-launch/catalog/tui-agent'
import { isTuiAgent } from '../../agent-launch/catalog/tui-agent-config'
import {
  getCommitMessageAgentCapability,
  getCommitMessageAgentSpec,
  getCommitMessageModel
} from '../../source-control/ai/generation/commit-message-agent-spec'

export type TabChatChoice = {
  agent: TuiAgent
  /** Absent: the agent's own default model. */
  model?: string
  /** A level the model lists; absent: the model's default. Kept while Ultracode is on. */
  effort?: string
  /** Fast mode (Claude) or the fast service tier (Codex), for agent starts. */
  fast: boolean
  /** Claude's Ultracode effort, for agent starts. */
  ultracode: boolean
  /** Codex's picked service tier, so the picker shows the tier it was given. */
  serviceTier?: string
  /** Names the picker showed, for the closed trigger. */
  modelLabel?: string
  effortLabel?: string
}

export const ULTRACODE_EFFORT = 'ultracode'

/** Claude on Haiku, its own effort, nothing else: the fastest answer. */
export const DEFAULT_TAB_CHAT_CHOICE: TabChatChoice = {
  agent: 'claude',
  model: 'haiku',
  modelLabel: 'Haiku',
  fast: false,
  ultracode: false
}

const LEGACY_MODELS: Record<string, string> = { haiku: 'Haiku', sonnet: 'Sonnet', opus: 'Opus' }
// Values the picker uses for "no choice made"; never a model or level of their own.
const NOT_A_VALUE = new Set(['', 'default', 'arguments', '__text_action_default__'])
const MAX_VALUE = 200

function text(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed && trimmed.length <= MAX_VALUE && !NOT_A_VALUE.has(trimmed) ? trimmed : undefined
}

/** The saved choice, or the old `model: 'haiku' | 'sonnet' | 'opus'` pref moved over to Claude. */
export function readTabChatChoice(saved: unknown, legacyModel?: unknown): TabChatChoice {
  if (saved && typeof saved === 'object' && isTuiAgent((saved as { agent?: unknown }).agent)) {
    const raw = saved as Record<string, unknown>
    const effort = text(raw.effort)
    const model = text(raw.model)
    const serviceTier = text(raw.serviceTier)
    const modelLabel = text(raw.modelLabel)
    const effortLabel = text(raw.effortLabel)
    return {
      agent: raw.agent as TuiAgent,
      ...(model ? { model } : {}),
      ...(effort && effort !== ULTRACODE_EFFORT ? { effort } : {}),
      fast: raw.fast === true,
      ultracode: raw.ultracode === true,
      ...(serviceTier ? { serviceTier } : {}),
      ...(modelLabel ? { modelLabel } : {}),
      ...(effortLabel ? { effortLabel } : {})
    }
  }
  if (typeof legacyModel === 'string' && Object.hasOwn(LEGACY_MODELS, legacyModel)) {
    return {
      ...DEFAULT_TAB_CHAT_CHOICE,
      model: legacyModel,
      modelLabel: LEGACY_MODELS[legacyModel]
    }
  }
  return DEFAULT_TAB_CHAT_CHOICE
}

export type TabChatGenerationParams = {
  agentId: TuiAgent
  model: string
  thinkingLevel?: string
}

/** Whether text generation takes this level for the model, so a quick answer never fails on it. */
function levelFits(agentId: TuiAgent, model: string, level: string): boolean {
  const spec = getCommitMessageAgentSpec(agentId)
  const listed = spec?.models.find((candidate) => candidate.id === model)
  if (listed) {
    return listed.thinkingLevels?.some((candidate) => candidate.id === level) ?? false
  }
  const found = getCommitMessageModel(agentId, model)
  if (!found) {
    return false
  }
  return found.thinkingLevels ? found.thinkingLevels.some((l) => l.id === level) : true
}

/**
 * What a quick answer runs: the agent, its model, and the effort as a thinking level. Fast and
 * Ultracode are left out: text generation has no switch for either. With no agent named (an older
 * window), Claude on the model asked for, or Haiku.
 */
export function tabChatGenerationParams(input: {
  agent?: string
  model?: string
  effort?: string
}): TabChatGenerationParams {
  const agentId = isTuiAgent(input.agent) ? input.agent : 'claude'
  const model =
    text(input.model) ??
    (agentId === 'claude' ? 'haiku' : getCommitMessageAgentCapability(agentId)?.defaultModelId) ??
    ''
  const level = text(input.effort)
  const thinkingLevel =
    level && level !== ULTRACODE_EFFORT && model && levelFits(agentId, model, level)
      ? level
      : undefined
  return { agentId, model, ...(thinkingLevel ? { thinkingLevel } : {}) }
}
