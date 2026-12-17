// Forca fork: the "Find icons" AI pick (fleet/plans/spaces-rooms.md, Find icons). One cheap model
// call per project names one icon from the list the app can draw, and one emoji.

/** How much of the README the model reads. */
export const ICON_AI_README_CHARS = 1500
export const ICON_AI_DESCRIPTION_CHARS = 400
export const ICON_AI_REASON_CHARS = 120
export const ICON_AI_MAX_ICON_NAMES = 100

export type IconAiRequest = {
  /** Only names the lane, so two projects' calls never cancel each other. */
  repoId: string
  name: string
  description: string
  readme: string
  /** The icon names the app can draw; the model must pick one of these. */
  iconNames: string[]
}

export type IconAiPick = {
  icon: { name: string; why: string } | null
  emoji: { emoji: string; why: string } | null
}

/** Badges, images, HTML and link targets say nothing about the project and cost tokens. */
export function readmeForIconAi(readme: string): string {
  return readme
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
    .slice(0, ICON_AI_README_CHARS)
}

export function buildIconAiPrompt(request: Omit<IconAiRequest, 'repoId'>): string {
  const about = [
    `Project name: ${request.name}`,
    request.description ? `Description: ${request.description}` : '',
    request.readme ? `README (start):\n${request.readme}` : ''
  ]
    .filter(Boolean)
    .join('\n')
  return [
    'Pick an icon for a software project so its owner can tell it apart in a list of 40 projects.',
    'Do not use any tools. Reply with only one JSON object, no other text:',
    '{"icon":"<one name from the list>","iconReason":"<why, under 12 words>","emoji":"<one emoji>","emojiReason":"<why, under 12 words>"}',
    `Icon names you may use: ${request.iconNames.join(', ')}`,
    'Pick what the project is about, not the language it is written in.',
    '',
    about
  ].join('\n')
}

function oneLine(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().slice(0, ICON_AI_REASON_CHARS)
    : ''
}

/** One emoji: a pictograph, optionally with skin tone, variation selector or ZWJ sequence. */
export function isSingleEmoji(value: string): boolean {
  if (!value || value.length > 16) {
    return false
  }
  return /^\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\ufe0f|\u200d\p{Extended_Pictographic})*$/u.test(
    value
  )
}

export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function firstJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start === -1 || end <= start) {
    return null
  }
  try {
    // Models sometimes break a reason over two lines, which JSON forbids inside a string.
    const parsed: unknown = JSON.parse(raw.slice(start, end + 1).replace(/[\r\n\t]+/g, ' '))
    return isJsonObject(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** The model's reply, kept only where it names a real icon and a real emoji; null when neither. */
export function parseIconAiReply(raw: string, iconNames: readonly string[]): IconAiPick | null {
  const reply = firstJsonObject(raw)
  if (!reply) {
    return null
  }
  const wanted = typeof reply.icon === 'string' ? reply.icon.trim().toLowerCase() : ''
  const name = iconNames.find((candidate) => candidate.toLowerCase() === wanted)
  const emoji = typeof reply.emoji === 'string' ? reply.emoji.trim() : ''
  const pick: IconAiPick = {
    icon: name ? { name, why: oneLine(reply.iconReason) } : null,
    emoji: isSingleEmoji(emoji) ? { emoji, why: oneLine(reply.emojiReason) } : null
  }
  return pick.icon || pick.emoji ? pick : null
}
