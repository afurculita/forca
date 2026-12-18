// Forca fork (fleet/plans/dev-pill.md, step 2): the dev panel's search. A tile matches when every
// word typed appears in its name or keywords.

export function matchesQuery(words: string, query: string): boolean {
  const haystack = words.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}
