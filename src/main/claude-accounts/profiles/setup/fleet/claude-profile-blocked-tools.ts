// Forca fork: chats share pages only as Forca Artifacts (`orca artifacts share`). Every profile's
// settings deny Claude's own publishing tools, so no chat can publish on claude.ai. Deny rules hold
// even when a chat skips permission prompts.

/** Claude's Artifact tools and the claude.ai Claude Docs connector. */
export const FORCA_BLOCKED_CLAUDE_TOOLS: readonly string[] = [
  'Artifact',
  'ArtifactComments',
  'ArtifactData',
  'ArtifactCheck',
  'mcp__claude_ai_Claude_Docs'
]

type SettingsObject = Record<string, unknown>

function isObject(value: unknown): value is SettingsObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string')
}

/**
 * Adds the blocked tools to `permissions.deny` when missing, after the user's own rules. A rule
 * the user removed comes back on the next sync. Malformed `permissions` or `deny` values stay as
 * they are, so nothing the user wrote is lost.
 */
export function withBlockedClaudeTools(settings: SettingsObject): SettingsObject {
  const permissions: unknown = settings.permissions ?? {}
  if (!isObject(permissions)) {
    return settings
  }
  const deny: unknown = permissions.deny ?? []
  if (!isStringList(deny)) {
    return settings
  }
  const missing = FORCA_BLOCKED_CLAUDE_TOOLS.filter((tool) => !deny.includes(tool))
  if (missing.length === 0) {
    return settings
  }
  return { ...settings, permissions: { ...permissions, deny: [...deny, ...missing] } }
}
