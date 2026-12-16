// Forca fork: section marks in a ✦ Ask answer as links (fleet/plans/wikipedia.md, step 4). The
// page text the chat sends marks heading n as [§n]; an answer that cites [§n] shows "§ <heading>",
// and a click scrolls the reading view there. Marks for no known section are dropped.

const MARK = /\s?\[§\s*(\d{1,4})\s*\]/g
const HREF_PREFIX = '#forca-section-'

/** Markdown link text: brackets and backslashes escaped, kept short. */
function linkText(text: string): string {
  const short = text.length > 60 ? `${text.slice(0, 59)}…` : text
  return short.replace(/[\\[\]]/g, (char) => `\\${char}`)
}

/** The answer with each [§n] as a markdown link to section n, or removed when n is unknown. */
export function linkSectionMarks(text: string, headings: readonly string[]): string {
  return text.replace(MARK, (_whole, digits: string) => {
    const at = Number(digits)
    const heading = headings[at - 1]
    return heading ? ` [§ ${linkText(heading)}](${HREF_PREFIX}${at})` : ''
  })
}

/** The section number (from 1) a link points at, or null for any other link. */
export function sectionFromHref(href: string | undefined): number | null {
  if (!href?.startsWith(HREF_PREFIX)) {
    return null
  }
  const at = Number(href.slice(HREF_PREFIX.length))
  return Number.isInteger(at) && at >= 1 ? at : null
}
