import type { ArcRule } from '../../../../../shared/fleet/link-routing'
import type { LinkRule, LinkRuleTarget } from '../link-rules'

/**
 * Forca fork (fleet/plans/link-routing.md, Settings › Links): rule targets as one select value,
 * and how an Arc route maps onto a Forca rule. Pure, so the import is easy to test.
 */

export type TargetValue = `space:${string}` | 'on-screen' | 'link-window' | 'system-browser'

export function targetValue(target: LinkRuleTarget): TargetValue {
  return target.kind === 'space' ? `space:${target.spaceId}` : target.kind
}

export function targetFromValue(value: string): LinkRuleTarget | null {
  if (value.startsWith('space:') && value.length > 'space:'.length) {
    return { kind: 'space', spaceId: value.slice('space:'.length) }
  }
  if (value === 'on-screen' || value === 'link-window' || value === 'system-browser') {
    return { kind: value }
  }
  return null
}

export const SKIP = 'skip'

export type ArcImportRow = {
  rule: ArcRule
  /** A target value, or SKIP. */
  choice: string
  /** True when a rule with the same match is already in Forca. */
  duplicate: boolean
}

/**
 * The first guess for each Arc route: a Forca space with the same name, Arc's "most recent space"
 * as the screen, Little Arc as the link window. Arc spaces with no Forca twin, and rules already
 * here, start as Skip.
 */
export function arcImportRows(
  arcRules: readonly ArcRule[],
  spaces: readonly { id: string; name: string }[],
  existing: readonly LinkRule[]
): ArcImportRow[] {
  const byName = new Map(spaces.map((space) => [space.name.trim().toLowerCase(), space.id]))
  return arcRules.map((rule) => {
    const duplicate = existing.some(
      (entry) =>
        entry.match.kind === rule.match.kind &&
        entry.match.value.toLowerCase() === rule.match.value.toLowerCase()
    )
    let choice: string = SKIP
    const { destination } = rule
    if (destination.kind === 'most-recent') {
      choice = 'on-screen'
    } else if (destination.kind === 'little-arc') {
      choice = 'link-window'
    } else {
      const spaceId = destination.arcSpaceName
        ? byName.get(destination.arcSpaceName.trim().toLowerCase())
        : undefined
      choice = spaceId ? `space:${spaceId}` : SKIP
    }
    return { rule, choice: duplicate ? SKIP : choice, duplicate }
  })
}

/** The rules an import adds: every row not skipped. */
export function rulesToImport(
  rows: readonly ArcImportRow[]
): { match: LinkRule['match']; target: LinkRuleTarget; source: 'arc' }[] {
  return rows.flatMap((row) => {
    const target = targetFromValue(row.choice)
    return target ? [{ match: row.rule.match, target, source: 'arc' as const }] : []
  })
}
