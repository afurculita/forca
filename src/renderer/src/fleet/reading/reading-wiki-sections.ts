// Forca fork: a wiki article's sections, for "Simpler" (fleet/plans/wikipedia.md, step 3). A
// section runs from its heading to the next heading at its level or above; "lead" is the text
// before the first heading. Sub-sections count as part of their section.
import { SIMPLER_INPUT_CHARS } from '../../../../shared/fleet/reading/reading-simpler'
import type { ReadingBlock } from './reading-article'

export const LEAD_SECTION = 'lead'

export type WikiSection = { id: string; heading: string; text: string }

/** Headings deeper than this are part of their parent section, with no button of their own. */
const MAX_LEVEL = 3
/** A section shorter than this is already short: no button. */
const MIN_CHARS = 280

/** A block as plain text for the model: headings on their own line, lists as "- " lines. */
export function readable(block: ReadingBlock): string {
  if (block.kind === 'list') {
    return (block.items ?? []).map((item) => `- ${item}`).join('\n')
  }
  if (block.kind === 'heading') {
    return `\n${block.text}\n`
  }
  if (block.kind === 'para' || block.kind === 'quote') {
    // Footnote marks mean nothing to the model.
    return block.text.replace(/\[(?:\d{1,4}|[a-z]{1,2}|[a-z]+ \d{1,4})\]/gi, '')
  }
  return ''
}

/** The sections worth a "Simpler" button, by their heading's block id (or "lead"). */
export function wikiSections(blocks: readonly ReadingBlock[]): Map<string, WikiSection> {
  const sections = new Map<string, WikiSection>()
  const add = (id: string, heading: string, parts: ReadingBlock[]): void => {
    const text = parts
      .map(readable)
      .filter(Boolean)
      .join('\n\n')
      .trim()
      .slice(0, SIMPLER_INPUT_CHARS)
    if (text.length >= MIN_CHARS) {
      sections.set(id, { id, heading, text })
    }
  }
  const firstHeading = blocks.findIndex((block) => block.kind === 'heading')
  add(LEAD_SECTION, '', firstHeading === -1 ? [...blocks] : blocks.slice(0, firstHeading))
  blocks.forEach((block, index) => {
    const level = block.level ?? 2
    if (block.kind !== 'heading' || level > MAX_LEVEL) {
      return
    }
    const parts: ReadingBlock[] = []
    for (const next of blocks.slice(index + 1)) {
      if (next.kind === 'heading' && (next.level ?? 2) <= level) {
        break
      }
      parts.push(next)
    }
    add(block.id, block.text, parts)
  })
  return sections
}
