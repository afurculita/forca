/** A profile's color and emoji, and an optional display name set in Forca. */
export type ProfileLook = {
  color: string
  emoji: string
  /** Set when the user renamed the profile in Forca; upstream labels cannot be changed. */
  name?: string
}

export const PROFILE_COLORS: readonly { hex: string; label: string }[] = [
  { hex: '#7c5cff', label: 'Violet' },
  { hex: '#0ea5e9', label: 'Blue' },
  { hex: '#16a34a', label: 'Green' },
  { hex: '#ea580c', label: 'Orange' },
  { hex: '#db2777', label: 'Pink' },
  { hex: '#64748b', label: 'Slate' },
  { hex: '#ca8a04', label: 'Amber' },
  { hex: '#0891b2', label: 'Teal' }
]

export const PROFILE_EMOJIS: readonly string[] = ['🛠', '💼', '🌐', '🧪', '🎨', '🔒', '🚀', '🧭']

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const MAX_EMOJI_LENGTH = 8
const MAX_NAME_LENGTH = 50

function hashColor(profileId: string): string {
  let sum = 0
  for (const char of profileId) {
    sum = (sum + (char.codePointAt(0) ?? 0)) % 997
  }
  return PROFILE_COLORS[sum % PROFILE_COLORS.length].hex
}

/** The look a profile has before anyone picks one: Default is slate with a globe, others get a stable color. */
export function defaultProfileLook(profileId: string): ProfileLook {
  return profileId === 'default'
    ? { color: '#64748b', emoji: '🌐' }
    : { color: hashColor(profileId), emoji: '' }
}

export function resolveProfileLook(
  looks: Readonly<Record<string, ProfileLook>>,
  profileId: string
): ProfileLook {
  return looks[profileId] ?? defaultProfileLook(profileId)
}

/** Keeps a stored or typed look safe to render; null when nothing usable is left. */
export function normalizeProfileLook(value: unknown): ProfileLook | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(value))
  const color =
    typeof record.color === 'string' && HEX_COLOR.test(record.color) ? record.color : null
  if (!color) {
    return null
  }
  const emoji =
    typeof record.emoji === 'string' ? record.emoji.trim().slice(0, MAX_EMOJI_LENGTH) : ''
  const name = typeof record.name === 'string' ? record.name.trim().slice(0, MAX_NAME_LENGTH) : ''
  return name ? { color, emoji, name } : { color, emoji }
}

/** The name to show: the Forca rename when set, else the profile's own label. */
export function profileDisplayName(look: ProfileLook | undefined, label: string): string {
  return look?.name || label
}
