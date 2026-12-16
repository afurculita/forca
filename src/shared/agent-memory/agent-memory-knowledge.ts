// Forca fork: the general knowledge base's notes: Markdown files named by a slug of their title.

export type AgentMemoryKnowledgeNote = {
  name: string
  title: string
  /** ISO time of the last change. */
  updated: string
  /** The first line of text under the title, cut short. */
  snippet: string
}

/** A safe file name for a note's title: "Release checklist" → "release-checklist.md"; null for none. */
export function knowledgeNoteName(title: string): string | null {
  const slug = title
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return slug ? `${slug}.md` : null
}

/** A name another call handed back: one plain Markdown file, never a path. */
export function isKnowledgeNoteName(name: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{0,120}\.md$/i.test(name) && !name.includes('..')
}

/** The note's first heading, else its name without ".md". */
export function knowledgeNoteTitle(name: string, text: string): string {
  const heading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim()
  return heading || name.replace(/\.md$/i, '').replace(/-/g, ' ')
}

/** The first line of prose, for the notes list. */
export function knowledgeNoteSnippet(text: string): string {
  const line = text
    .split(/\r?\n/)
    .map((entry) => entry.replace(/^[-*>\s]+/, '').trim())
    .find((entry) => entry !== '' && !entry.startsWith('#'))
  return (line ?? '').slice(0, 140)
}

/** `name`, or "name-2.md", "name-3.md"… when taken. */
export function freeKnowledgeNoteName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(name)) {
    return name
  }
  const base = name.replace(/\.md$/i, '')
  let n = 2
  while (taken.has(`${base}-${n}.md`)) {
    n += 1
  }
  return `${base}-${n}.md`
}

/** A note found by words: the line that holds most of them stands for it. */
export type AgentMemoryKnowledgeMatch = { name: string; title: string; line: string }

/**
 * The line to show when `text` holds every word (any case), anywhere in the note; null when a
 * word is missing. The line holding the most words wins, the first one on a tie.
 */
export function knowledgeNoteMatch(text: string, words: readonly string[]): string | null {
  const lower = words.map((word) => word.toLowerCase()).filter(Boolean)
  if (lower.length === 0 || !lower.every((word) => text.toLowerCase().includes(word))) {
    return null
  }
  let best = ''
  let most = 0
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[#\-*>\s]+/, '').trim()
    // A heading counts a little less, so a line of prose that holds as much wins.
    const held =
      lower.filter((word) => line.toLowerCase().includes(word)).length -
      (raw.trimStart().startsWith('#') ? 0.5 : 0)
    if (held > most) {
      best = line
      most = held
    }
  }
  return best.slice(0, 160)
}
