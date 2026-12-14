import {
  DEFAULT_REPO_BADGE_COLOR,
  REPO_COLORS,
  resolveRepoBadgeColor
} from '../../../../shared/repository/appearance/repo-badge-color'

/** The project colours a space can get on its own: the settings palette without the grey. */
export const SPACE_PALETTE: readonly string[] = REPO_COLORS.filter(
  (color) => color !== DEFAULT_REPO_BADGE_COLOR
)

/**
 * A palette colour for each project still on the default grey, so spaces look different. The
 * least-used colour goes first (palette order breaks ties); `only` limits it to some projects.
 */
export function colorsForGreySpaces(
  repos: readonly { id: string; badgeColor: string }[],
  only?: ReadonlySet<string>
): Map<string, string> {
  const used = new Map(SPACE_PALETTE.map((color) => [color, 0]))
  for (const repo of repos) {
    const color = resolveRepoBadgeColor(repo.badgeColor)
    const count = used.get(color)
    if (count !== undefined) {
      used.set(color, count + 1)
    }
  }
  const result = new Map<string, string>()
  for (const repo of repos) {
    if (
      (only && !only.has(repo.id)) ||
      resolveRepoBadgeColor(repo.badgeColor) !== DEFAULT_REPO_BADGE_COLOR
    ) {
      continue
    }
    let pick = SPACE_PALETTE[0] ?? DEFAULT_REPO_BADGE_COLOR
    for (const color of SPACE_PALETTE) {
      if ((used.get(color) ?? 0) < (used.get(pick) ?? 0)) {
        pick = color
      }
    }
    used.set(pick, (used.get(pick) ?? 0) + 1)
    result.set(repo.id, pick)
  }
  return result
}

function luminance(color: string): number {
  const hex = resolveRepoBadgeColor(color)
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const unit = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}

/** WCAG contrast between two colours. */
export function contrastBetween(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

/** Black or white, whichever reads better on a space's colour. */
export function readableTextOn(color: string): '#000000' | '#ffffff' {
  return contrastBetween(color, '#000000') >= contrastBetween(color, '#ffffff')
    ? '#000000'
    : '#ffffff'
}
