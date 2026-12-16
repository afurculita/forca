// Forca fork: what the reading view's text needs to draw wiki links (fleet/plans/wikipedia.md,
// step 1). Set only around a wiki article; plain pages draw their links as before.
import { createContext } from 'react'
import type { ReadingArticle } from './reading-article'
import type { WikiNote } from './reading-wiki-data'
import type { WikiSection } from './reading-wiki-sections'

export type WikiPeekTarget =
  | { kind: 'article'; title: string; href: string }
  | { kind: 'note'; label: string; text: string; urls: string[] }

export type WikiLinks = {
  pageId: string
  article: Pick<ReadingArticle, 'url' | 'title' | 'lang'>
  /** Sections with a "Simpler" button, by heading block id or "lead" (step 3). */
  sections: ReadonlyMap<string, WikiSection>
  pageUrl: string
  notes: ReadonlyMap<string, WikiNote>
  /** Shows the peek for `target` next to `anchor` after a short wait; null starts to hide it. */
  hover: (target: WikiPeekTarget | null, anchor: HTMLElement | null) => void
  /** Shows the peek at once, whatever the Settings switch for hover previews says (a click). */
  show: (target: WikiPeekTarget, anchor: HTMLElement) => void
}

export const ReadingWikiContext = createContext<WikiLinks | null>(null)
