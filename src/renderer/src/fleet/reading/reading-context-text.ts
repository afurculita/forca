// Forca fork: an open reading view as the tab chat's page text (fleet/plans/reading-mode.md step 3,
// fleet/plans/wikipedia.md step 2). The chat then reads the clean article, not the page's menus,
// ads and footers. A wiki article starts with its description and infobox facts.
import type { ReadingArticle, ReadingBlock } from './reading-article'

/** The article's headings in order. Heading n (from 1) is marked [§n] in the chat's page text. */
export function readingSectionMarks(article: ReadingArticle): { id: string; text: string }[] {
  return article.blocks
    .filter((block) => block.kind === 'heading' && block.text.trim())
    .map((block) => ({ id: block.id, text: block.text.trim() }))
}

function blockLines(block: ReadingBlock, mark: number | undefined): string[] {
  if (block.kind === 'heading') {
    const hashes = '#'.repeat(Math.min(6, Math.max(2, block.level ?? 2)))
    return ['', `${hashes} ${block.text}${mark ? ` [§${mark}]` : ''}`]
  }
  if (block.kind === 'list') {
    return (block.items ?? []).map((item) => `- ${item}`)
  }
  if (block.kind === 'table') {
    return [block.text, ...(block.rows ?? []).map((row) => row.join(' | '))].filter(Boolean)
  }
  if (block.kind === 'comment' && block.comment) {
    return [`${block.comment.author}: ${block.text}`]
  }
  return block.text ? [block.text] : []
}

/** The reading view's article as plain text, in page order. */
export function readingContextText(article: ReadingArticle): string {
  const lines: string[] = [`# ${article.title}`]
  const wiki = article.wiki
  if (wiki?.description) {
    lines.push(wiki.description)
  }
  const facts = wiki?.facts?.rows.filter((row) => row.kind === 'row') ?? []
  if (facts.length > 0) {
    lines.push('', 'Facts:', ...facts.map((row) => `- ${row.label}: ${row.value}`))
  }
  lines.push('')
  // Headings carry [§n], so ✦ Ask answers can link to the section they used.
  const marks = new Map(
    readingSectionMarks(article).map((section, index) => [section.id, index + 1])
  )
  for (const block of article.blocks) {
    lines.push(...blockLines(block, marks.get(block.id)))
  }
  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// The last text selected inside a reading view. Kept here because focusing the chat's box moves
// the selection away before the chat reads it; a click in the view that selects nothing clears it.
let lastSelection: { pageId: string; text: string } | null = null
let watching = false

function noteSelection(): void {
  const selection = window.getSelection()
  const at = selection?.anchorNode
  const node = at instanceof Element ? at : at?.parentElement
  const view = node?.closest<HTMLElement>('[data-reading-view]')
  const pageId = view?.dataset.readingPage
  if (!pageId) {
    return
  }
  const text = selection ? selection.toString().trim() : ''
  lastSelection = text ? { pageId, text } : null
}

/** Starts noting selections in reading views; the view calls it when it opens. */
export function watchReadingSelection(): void {
  if (!watching) {
    watching = true
    document.addEventListener('selectionchange', noteSelection)
  }
}

/** Text last selected inside this page's reading view, or null. */
export function readingSelection(pageId: string): string | null {
  return lastSelection?.pageId === pageId ? lastSelection.text : null
}
