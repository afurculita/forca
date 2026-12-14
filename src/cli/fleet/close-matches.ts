// Forca fork: the names a mistyped one probably meant, for the fleet CLI commands' errors.
import { levenshtein } from '../../shared/text/edit-distance'

const MAX_MATCHES = 5

/** Up to five names close to `input`: same letters in another case, a part of it, or a small typo. */
export function closeMatches(input: string, keys: readonly string[]): string[] {
  const lower = input.toLowerCase()
  const limit = Math.max(2, Math.floor(input.length / 3))
  return keys
    .map((key) => {
      const candidate = key.toLowerCase()
      const contains = candidate.includes(lower) || lower.includes(candidate)
      const distance = levenshtein(lower, candidate)
      return { key, score: contains ? Math.min(distance, 1) : distance }
    })
    .filter(({ score }) => score <= limit)
    .sort((a, b) => a.score - b.score || a.key.localeCompare(b.key))
    .slice(0, MAX_MATCHES)
    .map(({ key }) => key)
}
