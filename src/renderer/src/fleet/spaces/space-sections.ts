/** Forca fork: the space sidebar's own sections, their order and which are hidden. */
export const SPACE_SECTION_IDS = [
  'favorites',
  'links',
  'needsYou',
  'work',
  'tabs',
  'chats',
  'threads',
  'children',
  'folders'
] as const

export type SpaceSectionId = (typeof SPACE_SECTION_IDS)[number]

export type SpaceSections = {
  order: SpaceSectionId[]
  hidden: SpaceSectionId[]
}

export const DEFAULT_SPACE_SECTIONS: SpaceSections = { order: [...SPACE_SECTION_IDS], hidden: [] }

function isSectionId(value: unknown): value is SpaceSectionId {
  return typeof value === 'string' && (SPACE_SECTION_IDS as readonly string[]).includes(value)
}

/** Saved sections, cleaned: unknown ids and repeats drop, a section new since the save joins
 *  after the section it follows by default, so an update never hides or loses one. */
export function parseSpaceSections(value: unknown): SpaceSections {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  const order = [...new Set(Array.isArray(raw.order) ? raw.order.filter(isSectionId) : [])]
  SPACE_SECTION_IDS.forEach((id, index) => {
    if (order.includes(id)) {
      return
    }
    const before = SPACE_SECTION_IDS.slice(0, index).findLast((earlier) => order.includes(earlier))
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, id)
  })
  const hidden = [...new Set(Array.isArray(raw.hidden) ? raw.hidden.filter(isSectionId) : [])]
  return { order, hidden }
}

/** Swaps a section with its neighbour; at either end nothing moves. */
export function moveSpaceSection(
  sections: SpaceSections,
  id: SpaceSectionId,
  direction: 1 | -1
): SpaceSections {
  const from = sections.order.indexOf(id)
  const to = from + direction
  if (from === -1 || to < 0 || to >= sections.order.length) {
    return sections
  }
  const order = [...sections.order]
  order[from] = order[to]!
  order[to] = id
  return { ...sections, order }
}

export function showSpaceSection(
  sections: SpaceSections,
  id: SpaceSectionId,
  shown: boolean
): SpaceSections {
  const hidden = sections.hidden.filter((other) => other !== id)
  return { ...sections, hidden: shown ? hidden : [...hidden, id] }
}
