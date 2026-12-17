// Forca fork: how a site theme looks on one site (fleet/plans/site-themes.md). Pure rules only:
// the look's fields, their defaults and reading a stored look back. A field set to 'site' keeps the
// site's own style for that part.

export const SITE_FONTS = ['site', 'serif', 'sans'] as const
export const SITE_WIDTHS = ['site', 'narrow', 'medium', 'wide'] as const
export const SITE_COLORS = ['site', 'light', 'sepia', 'dark'] as const
export const SITE_SIZES = [14, 15, 16, 17, 18, 19, 20, 22] as const
/** Replies deeper than this fold; 0 folds nothing. */
export const SITE_FOLDS = [0, 2, 3, 4, 5] as const

export type SiteFont = (typeof SITE_FONTS)[number]
export type SiteWidth = (typeof SITE_WIDTHS)[number]
export type SiteColors = (typeof SITE_COLORS)[number]

export type SiteLook = {
  /** Text size in px. */
  size: number
  font: SiteFont
  width: SiteWidth
  colors: SiteColors
  fold: number
  /** The post's author is marked in the comments. */
  markPoster: boolean
  /** A recipe's own switches, like the Hacker News tools; only the recipe's keys are kept. */
  extras: Record<string, boolean>
}

export const DEFAULT_SITE_LOOK: SiteLook = {
  size: 18,
  font: 'site',
  width: 'site',
  colors: 'site',
  fold: 0,
  markPoster: false,
  extras: {}
}

function pick<T extends string | number>(value: unknown, options: readonly T[], fallback: T): T {
  return options.find((option) => option === value) ?? fallback
}

function parseExtras(value: unknown, fallback: Record<string, boolean>): Record<string, boolean> {
  const stored: Record<string, unknown> =
    typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...value } : {}
  const out: Record<string, boolean> = {}
  for (const [key, on] of Object.entries(fallback)) {
    out[key] = typeof stored[key] === 'boolean' ? stored[key] : on
  }
  return out
}

/** A stored look; a missing or broken field takes the fallback's value. Null when not a look. */
export function parseSiteLook(
  value: unknown,
  fallback: SiteLook = DEFAULT_SITE_LOOK
): SiteLook | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null
  }
  const record: Record<string, unknown> = { ...value }
  return {
    size: pick(record.size, SITE_SIZES, fallback.size),
    font: pick(record.font, SITE_FONTS, fallback.font),
    width: pick(record.width, SITE_WIDTHS, fallback.width),
    colors: pick(record.colors, SITE_COLORS, fallback.colors),
    fold: pick(record.fold, SITE_FOLDS, fallback.fold),
    markPoster: typeof record.markPoster === 'boolean' ? record.markPoster : fallback.markPoster,
    extras: parseExtras(record.extras, fallback.extras)
  }
}

/** The next text size up (+1) or down (-1), staying within the list. */
export function stepSiteSize(size: number, step: 1 | -1): number {
  const index = SITE_SIZES.findIndex((option) => option >= size)
  const at = index === -1 ? SITE_SIZES.length - 1 : index
  return SITE_SIZES[Math.min(SITE_SIZES.length - 1, Math.max(0, at + step))] ?? size
}
