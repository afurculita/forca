// Forca fork: the last agent setups started from the Start box menu (fleet/plans/launcher-sidebar.md).
// A setup is an agent plus the choices made in its options panel, such as a model or an effort.
// Plain launches with no choices are not kept: the agent's own row already starts those.
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'
import type { AgentDedicatedChoices } from '../../../../shared/agent-launch/choices/agent-launch-choices'
import { isAgentPermissionChoice } from '../../../../shared/agent-launch/permissions/tui-agent-permission-choice'
import type {
  AgentPickerDraft,
  AgentPickerSurface
} from '../../../../shared/agent-launch/picker/agent-launch-picker'

export const RECENT_SETUPS_MAX = 3

export type RecentSetup = {
  agent: TuiAgent
  surface: AgentPickerSurface
  choices: AgentDedicatedChoices
  arguments?: string
}

/** The kept part of a launched draft, or null when it chose nothing beyond the agent. */
export function recentSetupFromDraft(draft: AgentPickerDraft): RecentSetup | null {
  const { model, options, permissionMode } = draft.choices
  const kept: AgentDedicatedChoices = {}
  if (model) {
    kept.model = model
  }
  const keptOptions = Object.fromEntries(
    Object.entries(options ?? {}).filter(([, value]) => Boolean(value))
  )
  if (Object.keys(keptOptions).length > 0) {
    kept.options = keptOptions
  }
  if (permissionMode) {
    kept.permissionMode = permissionMode
  }
  const args = draft.arguments?.trim()
  if (Object.keys(kept).length === 0 && !args) {
    return null
  }
  return {
    agent: draft.agent,
    surface: draft.surface,
    choices: kept,
    ...(args ? { arguments: args } : {})
  }
}

/** Same agent, surface and choices: the same setup, whatever order its options were set in. */
export function recentSetupKey(setup: RecentSetup): string {
  const options = Object.entries(setup.choices.options ?? {}).sort(([a], [b]) => a.localeCompare(b))
  return JSON.stringify([
    setup.agent,
    setup.surface,
    setup.choices.model ?? null,
    options,
    setup.choices.permissionMode ?? null,
    setup.arguments ?? null
  ])
}

/** Newest first, no repeats, at most three. */
export function addRecentSetup(
  list: readonly RecentSetup[],
  setup: RecentSetup
): readonly RecentSetup[] {
  const key = recentSetupKey(setup)
  return [setup, ...list.filter((entry) => recentSetupKey(entry) !== key)].slice(
    0,
    RECENT_SETUPS_MAX
  )
}

/** What a row says after the agent's name, e.g. ["opus", "high effort"]. */
export function recentSetupParts(setup: RecentSetup): string[] {
  const parts: string[] = []
  if (setup.choices.model) {
    parts.push(setup.choices.model)
  }
  for (const [key, value] of Object.entries(setup.choices.options ?? {})) {
    parts.push(key === 'effort' ? `${value} effort` : value)
  }
  if (setup.choices.permissionMode) {
    parts.push(setup.choices.permissionMode)
  }
  if (setup.arguments) {
    parts.push(setup.arguments)
  }
  return parts
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringRecord(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) {
    return null
  }
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''
  )
  return Object.fromEntries(entries)
}

function parseOne(value: unknown): RecentSetup | null {
  if (!isRecord(value) || !isRecord(value.choices)) {
    return null
  }
  const { agent, surface, choices } = value
  if (!isTuiAgent(agent) || (surface !== 'chat' && surface !== 'terminal')) {
    return null
  }
  const options = stringRecord(choices.options)
  return recentSetupFromDraft({
    agent,
    surface,
    choices: {
      ...(typeof choices.model === 'string' ? { model: choices.model } : {}),
      ...(options ? { options } : {}),
      ...(isAgentPermissionChoice(choices.permissionMode)
        ? { permissionMode: choices.permissionMode }
        : {})
    },
    arguments: typeof value.arguments === 'string' ? value.arguments : undefined
  })
}

/** Saved setups; a broken or missing value gives an empty list. */
export function parseRecentSetups(raw: string | null): readonly RecentSetup[] {
  let saved: unknown = null
  try {
    saved = raw ? JSON.parse(raw) : null
  } catch {
    saved = null
  }
  if (!Array.isArray(saved)) {
    return []
  }
  return saved
    .map(parseOne)
    .filter((entry): entry is RecentSetup => entry !== null)
    .slice(0, RECENT_SETUPS_MAX)
}
