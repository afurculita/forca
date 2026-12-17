// Forca fork: the rules Block an element writes into My filters (fleet/plans/adblock.md, step 5).
/** A hiding rule in My filters, as Block an element writes it: `site##selector`. */
export type AdblockHideRule = { line: string; site: string; selector: string }

const HIDE_RULE = /^([^#\s,]+)##([^+^].*)$/

/** The site-specific hiding rules in My filters, in order, without repeats. */
export function adblockHideRules(myFilters: string): AdblockHideRule[] {
  const rules: AdblockHideRule[] = []
  const seen = new Set<string>()
  for (const raw of myFilters.split('\n')) {
    const line = raw.trim()
    const match = HIDE_RULE.exec(line)
    if (match && !seen.has(line)) {
      seen.add(line)
      rules.push({ line, site: match[1], selector: match[2] })
    }
  }
  return rules
}

/** My filters with a hiding rule for the selector on the site added once, at the end. */
export function withAdblockHideRule(myFilters: string, site: string, selector: string): string {
  const line = `${site.replace(/^www\./, '')}##${selector}`
  const lines = myFilters.split('\n').map((item) => item.trim())
  if (lines.includes(line)) {
    return myFilters
  }
  const base = myFilters.replace(/\s+$/, '')
  return base ? `${base}\n${line}` : line
}

/** My filters without this exact rule line. */
export function withoutAdblockFilterLine(myFilters: string, line: string): string {
  return myFilters
    .split('\n')
    .filter((item) => item.trim() !== line)
    .join('\n')
}
