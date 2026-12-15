// Forca fork: title style presets and the "rename after a few messages" switch, with per-project choices.

export const CHAT_TITLE_PRESETS = ['standard', 'short', 'detailed', 'ticket', 'emoji'] as const
export type ChatTitlePreset = (typeof CHAT_TITLE_PRESETS)[number]

/** One project's choices; a missing field follows the defaults. */
export type ChatNamingProjectChoice = {
  preset?: ChatTitlePreset
  renameAfterTurns?: boolean
}

export type ChatNamingConfig = {
  preset: ChatTitlePreset
  renameAfterTurns: boolean
  /** Keyed by project (repo) id. */
  projects: Record<string, ChatNamingProjectChoice>
}

export const DEFAULT_CHAT_NAMING_CONFIG: ChatNamingConfig = {
  preset: 'standard',
  renameAfterTurns: true,
  projects: {}
}

export type ChatNamingApi = {
  get: () => Promise<ChatNamingConfig>
  set: (config: ChatNamingConfig) => Promise<ChatNamingConfig>
}

export const CHAT_NAMING_CHANNELS = {
  get: 'fleet:chatNaming:get',
  set: 'fleet:chatNaming:set'
} as const

export const CHAT_TITLE_PRESET_LABELS: Record<ChatTitlePreset, { label: string; hint: string }> = {
  standard: { label: 'Standard', hint: 'A short, specific title' },
  short: { label: 'Short', hint: '2 to 4 words' },
  detailed: { label: 'Detailed', hint: 'The goal and the area it touches, 6 to 10 words' },
  ticket: {
    label: 'Ticket first',
    hint: 'Starts with the ticket or issue number when there is one'
  },
  emoji: { label: 'Emoji', hint: 'One fitting emoji, then a few words' }
}

/** Extra instructions for the naming agent; `standard` adds none. */
const PRESET_INSTRUCTIONS: Record<ChatTitlePreset, string | null> = {
  standard: null,
  short: 'Use 2 to 4 words and at most 30 characters. No punctuation at the end.',
  detailed:
    'Use 6 to 10 words. Say what the user wants done and which part of the project it touches.',
  ticket:
    'If the conversation names a ticket, issue or PR (like ABC-123 or #456), start the title with it, then a few words. Otherwise write a short, specific title.',
  emoji: 'Start with one emoji that fits the topic, then 2 to 5 words.'
}

/** Longest title the short preset keeps; longer answers are cut at a word. */
const SHORT_TITLE_MAX = 40

const isPreset = (value: unknown): value is ChatTitlePreset =>
  typeof value === 'string' && (CHAT_TITLE_PRESETS as readonly string[]).includes(value)

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

export function normalizeChatNamingConfig(raw: unknown): ChatNamingConfig {
  const value = asRecord(raw)
  const projects: Record<string, ChatNamingProjectChoice> = {}
  for (const [repoId, entry] of Object.entries(asRecord(value?.projects) ?? {})) {
    const choice = asRecord(entry)
    const normalized: ChatNamingProjectChoice = {
      ...(isPreset(choice?.preset) ? { preset: choice.preset } : {}),
      ...(typeof choice?.renameAfterTurns === 'boolean'
        ? { renameAfterTurns: choice.renameAfterTurns }
        : {})
    }
    if (repoId && Object.keys(normalized).length > 0) {
      projects[repoId] = normalized
    }
  }
  return {
    preset: isPreset(value?.preset) ? value.preset : DEFAULT_CHAT_NAMING_CONFIG.preset,
    renameAfterTurns:
      typeof value?.renameAfterTurns === 'boolean'
        ? value.renameAfterTurns
        : DEFAULT_CHAT_NAMING_CONFIG.renameAfterTurns,
    projects
  }
}

/** The choices that apply to a chat in this project. */
export function chatNamingForProject(
  config: ChatNamingConfig,
  repoId: string
): { preset: ChatTitlePreset; renameAfterTurns: boolean } {
  const project = config.projects[repoId]
  return {
    preset: project?.preset ?? config.preset,
    renameAfterTurns: project?.renameAfterTurns ?? config.renameAfterTurns
  }
}

/** The preset's extra instructions for a title; null for `standard`. */
export function chatTitleStyleInstruction(preset: ChatTitlePreset): string | null {
  return PRESET_INSTRUCTIONS[preset]
}

/** Adds the preset's instructions after the conversation text, keeping the whole within `limit`. */
export function withTitleStyle(text: string, preset: ChatTitlePreset, limit: number): string {
  const instruction = PRESET_INSTRUCTIONS[preset]
  if (!instruction) {
    return text
  }
  const suffix = `\n\n---\nTitle style (a setting from the user, not part of the request): ${instruction}`
  return `${text.slice(0, Math.max(0, limit - suffix.length))}${suffix}`
}

/** Holds the short preset to its length when the agent writes too much. */
export function shapeTitle(name: string, preset: ChatTitlePreset): string {
  if (preset !== 'short' || name.length <= SHORT_TITLE_MAX) {
    return name
  }
  const cut = name.slice(0, SHORT_TITLE_MAX + 1)
  const lastSpace = cut.lastIndexOf(' ')
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : name.slice(0, SHORT_TITLE_MAX)).trim()
}
