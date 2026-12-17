// Forca fork: a project's knowledge base, kept in the repo (docs/knowledge/ unless the project
// names another folder, like fleet/plans) so the team gets it with the code. Orca only reads it:
// sessions get a short index of its files, `orca memory search` looks in them, and the Memory page
// shows them. Decision files may say `status: replaced` in their frontmatter; those leave the index.
// The one write: the person clicks Save as decision file, and Orca adds a new file (never commits).

export const DEFAULT_PROJECT_KNOWLEDGE_FOLDER = 'docs/knowledge'

/** How many files a session's index names; the rest are found by search. */
export const PROJECT_KNOWLEDGE_INDEX_CAP = 15

export type ProjectKnowledgeFile = {
  /** From the repo's top, with forward slashes: "docs/knowledge/decisions/2026-12-15-gbrain.md". */
  path: string
  title: string
  kind: 'decision' | 'spec' | 'note'
  /** False for a decision marked replaced or superseded. */
  current: boolean
  /** The day it was decided or written (frontmatter `date`, else the file name's date). */
  date: string | null
  /** ISO time of the last change on disk. */
  updated: string
}

/** A folder inside the repo: relative, no `..`, no drive or leading slash. */
export function isSafeKnowledgeFolder(folder: string): boolean {
  const clean = folder.trim().replace(/\\/g, '/').replace(/\/+$/, '')
  return (
    clean.length > 0 &&
    clean.length <= 200 &&
    !clean.startsWith('/') &&
    !/^[a-z]:/i.test(clean) &&
    !clean.split('/').some((part) => part === '..' || part === '')
  )
}

/** The folder as stored: forward slashes, no trailing slash. */
export function normalKnowledgeFolder(folder: string): string {
  return folder.trim().replace(/\\/g, '/').replace(/\/+$/, '')
}

function frontmatter(text: string): Map<string, string> {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? ''
  const fields = new Map<string, string>()
  for (const line of block.split(/\r?\n/)) {
    const field = /^([a-z_]+):\s*(.*)$/i.exec(line)
    if (field) {
      fields.set(field[1].toLowerCase(), field[2].trim().replace(/^["']|["']$/g, ''))
    }
  }
  return fields
}

/** One file's entry, from its path, text and last change. */
export function projectKnowledgeFile(
  path: string,
  text: string,
  updated: string
): ProjectKnowledgeFile {
  const fields = frontmatter(text)
  const name = path.split('/').at(-1) ?? path
  const heading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim()
  const lower = path.toLowerCase()
  const kind = /(^|\/)decisions?\//.test(lower)
    ? 'decision'
    : /(^|\/)(specs?|plans?)\//.test(lower)
      ? 'spec'
      : 'note'
  const status = (fields.get('status') ?? '').toLowerCase()
  return {
    path,
    title: fields.get('title') || heading || name.replace(/\.md$/i, '').replace(/[-_]/g, ' '),
    kind,
    current: !['replaced', 'superseded', 'retired'].includes(status),
    date: fields.get('date') || /^(\d{4}-\d{2}-\d{2})/.exec(name)?.[1] || null,
    updated
  }
}

/** Decisions first, newest first; then the rest by their last change. */
export function sortProjectKnowledge(
  files: readonly ProjectKnowledgeFile[]
): ProjectKnowledgeFile[] {
  const when = (file: ProjectKnowledgeFile): string => file.date ?? file.updated.slice(0, 10)
  return files.toSorted(
    (a, b) =>
      Number(b.kind === 'decision') - Number(a.kind === 'decision') ||
      when(b).localeCompare(when(a)) ||
      a.path.localeCompare(b.path)
  )
}

export type ProjectKnowledgeIndex = {
  folder: string
  files: Pick<ProjectKnowledgeFile, 'path' | 'title' | 'kind' | 'date'>[]
  /** Current files left out of the index. */
  more: number
}

/** The index a session reads under its project's notes; '' when the folder holds nothing. */
export function projectKnowledgeIndexText(index: ProjectKnowledgeIndex | undefined): string {
  if (!index || index.files.length === 0) {
    return ''
  }
  const rows = index.files.map((file) => {
    const tag = file.kind === 'decision' ? `decision${file.date ? ` ${file.date}` : ''}, ` : ''
    return `- ${file.title} (${tag}${file.path})`
  })
  const more =
    index.more > 0 ? [`(${index.more} more files; \`orca memory search\` finds them.)`] : []
  return [
    '',
    '',
    `Project knowledge base, in the repo at ${index.folder}. Read a file before you answer about what it covers, and follow a current decision unless the person says otherwise:`,
    ...rows,
    ...more
  ].join('\n')
}

/** A decision's title from its text: the first sentence, cut at a word before 80 characters. */
export function decisionTitle(text: string): string {
  const first = text.trim().split(/(?<=[.!?])\s+|;\s+|\s+\u2014\s+/)[0] ?? ''
  const clean = first.replace(/[.!?]+$/, '').trim()
  if (clean.length <= 80) {
    return clean
  }
  const cut = clean.slice(0, 80)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40)).trimEnd()}…`
}

/** A new decision file's name: its day, then its title as a slug ("2026-12-16-use-gbrain.md"). */
export function decisionFileName(date: string, title: string): string | null {
  const slug = title
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && slug ? `${date}-${slug}.md` : null
}

/** The text Save as decision file proposes: frontmatter the index reads, then the decision. */
export function decisionFileText(input: {
  title: string
  text: string
  date: string
  source: string | null
}): string {
  const fields = [
    '---',
    'status: current',
    `date: ${input.date}`,
    ...(input.source ? [`source: ${input.source.replace(/\r?\n/g, ' ')}`] : []),
    '---'
  ]
  return `${[...fields, `# ${input.title}`, '', input.text.trim()].join('\n')}\n`
}
