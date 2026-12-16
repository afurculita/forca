// Forca fork: what the reading view's text needs to draw wiki links (fleet/plans/wikipedia.md,
// step 1). Set only around a wiki article; plain pages draw their links as before.
import { createContext } from 'react'

export type WikiPeekTarget =
  | { kind: 'article'; title: string; href: string }
  | { kind: 'note'; label: string; text: string }

export type WikiLinks = {
  pageUrl: string
  notes: ReadonlyMap<string, string>
  /** Shows the peek for `target` next to `anchor` after a short wait; null starts to hide it. */
  hover: (target: WikiPeekTarget | null, anchor: HTMLElement | null) => void
}

export const ReadingWikiContext = createContext<WikiLinks | null>(null)
