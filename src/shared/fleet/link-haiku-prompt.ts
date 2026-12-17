/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "ask Haiku"): the prompt that asks Haiku which
 * space an unsure link belongs to, and how its reply is read. Only the address, the page title and
 * the space names are sent, and only when the Settings › Links switch is on.
 */

export const LINK_HAIKU_URL_CHARS = 2000
export const LINK_HAIKU_TITLE_CHARS = 300
export const LINK_HAIKU_SPACE_CHARS = 120
export const LINK_HAIKU_MAX_SPACES = 60

export type LinkHaikuSpace = { id: string; name: string }

export type LinkHaikuRequest = {
  url: string
  title: string | null
  spaces: LinkHaikuSpace[]
}

/** Haiku's pick: a space id, or null when it is not sure. */
export type LinkHaikuResult = { spaceId: string | null }

const NOT_SURE = 'NOT SURE'

export function buildLinkHaikuPrompt(request: LinkHaikuRequest): string {
  const spaces = request.spaces
    .slice(0, LINK_HAIKU_MAX_SPACES)
    .map((space, index) => `${index + 1}. ${space.name.slice(0, LINK_HAIKU_SPACE_CHARS)}`)
  return [
    'A link was opened from another app. Pick the project it belongs to.',
    'Projects:',
    ...spaces,
    '',
    `Link: ${request.url.slice(0, LINK_HAIKU_URL_CHARS)}`,
    `Page title: ${request.title ? request.title.slice(0, LINK_HAIKU_TITLE_CHARS) : '(unknown)'}`,
    '',
    `Reply with only the project's number. If no project clearly fits, reply ${NOT_SURE}.`
  ].join('\n')
}

/** The project number in Haiku's reply, as a space id. Anything else reads as not sure. */
export function parseLinkHaikuReply(
  raw: string,
  spaces: readonly LinkHaikuSpace[]
): LinkHaikuResult {
  const text = raw.trim()
  if (!text || text.toUpperCase().includes(NOT_SURE)) {
    return { spaceId: null }
  }
  const match = /^\D{0,20}?(\d{1,3})\b/.exec(text)
  const index = match ? Number(match[1]) - 1 : -1
  const space = index >= 0 ? spaces.slice(0, LINK_HAIKU_MAX_SPACES)[index] : undefined
  return { spaceId: space?.id ?? null }
}
