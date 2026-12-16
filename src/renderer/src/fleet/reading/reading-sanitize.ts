// Forca fork: checks for what a web page sends back to the reading view (fleet/plans/reading-mode.md).
// The page is not trusted: values are cut short, and only http/https links are kept.

export type ReadingLink = { text: string; href: string }

export const MAX_TEXT = 20_000
export const MAX_META = 300
const MAX_LINKS = 100

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function str(value: unknown, max = MAX_TEXT): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

/** Text on one line. */
export function line(value: unknown, max = MAX_META): string {
  return str(value, max * 4)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** Paragraph text: spaces folded, but the page's line breaks (from <br>) kept. */
export function prose(value: unknown, max = MAX_TEXT): string {
  return str(value, max)
    .split('\n')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

export function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** An http or https URL, or null. */
export function webLink(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 4000) {
    return null
  }
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export function lines(value: unknown, max: number): string[] {
  return Array.isArray(value)
    ? value
        .slice(0, max)
        .map((item) => line(item, MAX_TEXT))
        .filter(Boolean)
    : []
}

export function links(value: unknown): ReadingLink[] {
  if (!Array.isArray(value)) {
    return []
  }
  const kept: ReadingLink[] = []
  for (const item of value.slice(0, MAX_LINKS)) {
    const href = isRecord(item) ? webLink(item.href) : null
    const text = isRecord(item) ? line(item.text) : ''
    if (href && text) {
      kept.push({ text, href })
    }
  }
  return kept
}
