// A design artifact is a folder `design/<slug>/` in a workspace: `index.html` (the design) plus
// `design.json` (what it is and how it was made). Plain files, so it works on any host and in
// folder workspaces without git.

export const DESIGN_ROOT = 'design'
export const DESIGN_ENTRY_FILE = 'index.html'
export const DESIGN_MANIFEST_FILE = 'design.json'
/** Forca's working files (craft rules, run briefs). Ignores itself so it never reaches git. */
export const DESIGN_WORK_DIR = `${DESIGN_ROOT}/.forca`
/** Reserved for the repo's design system (DESIGN.md, tokens.css). Never a design. */
export const DESIGN_SYSTEM_DIR = `${DESIGN_ROOT}/system`
export const DESIGN_SYSTEM_FILE = `${DESIGN_SYSTEM_DIR}/DESIGN.md`
/** Marks the placeholder page of a design that has no brief yet. */
export const DESIGN_STARTER_MARKER = '<!-- forca-design:starter -->'

export const DESIGN_KINDS = ['prototype', 'mobile', 'deck'] as const
export type DesignKind = (typeof DESIGN_KINDS)[number]

export const DESIGN_DEVICES = ['desktop', 'tablet', 'phone'] as const
export type DesignDevice = (typeof DESIGN_DEVICES)[number]

export const DESIGN_DEVICE_WIDTH: Record<DesignDevice, number> = {
  desktop: 1280,
  tablet: 820,
  phone: 390
}

export type DesignRound = {
  n: number
  at: string
  /** The brief or change request that started the round. */
  request: string
}

export type DesignManifest = {
  schemaVersion: 'forca-design/v1'
  title: string
  kind: DesignKind
  createdAt: string
  /** Where it came from: a brief typed in Forca, or a chat visual turned into a design. */
  source: { type: 'brief' } | { type: 'chat-visual'; file: string }
  rounds: DesignRound[]
}

const RESERVED_SLUGS = new Set(['system', '.forca'])

/** True for a folder under `design/` that can hold a design (not the design system, not Forca's work folder). */
export function isDesignFolderName(name: string): boolean {
  return name !== '' && !name.startsWith('.') && !RESERVED_SLUGS.has(name)
}

function toForwardSlashes(path: string): string {
  return path.replace(/\\/g, '/')
}

/** The design slug when `path` is a design's entry file (`…/design/<slug>/index.html`), else null. */
export function designSlugOfEntryPath(path: string): string | null {
  const match = /(?:^|\/)design\/([^/]+)\/index\.html$/.exec(toForwardSlashes(path))
  const slug = match?.[1]
  return slug && !RESERVED_SLUGS.has(slug) ? slug : null
}

export function isDesignEntryPath(path: string): boolean {
  return designSlugOfEntryPath(path) !== null
}

/** The workspace root of a design entry file's absolute path, with the path's own separator. */
export function workspaceRootOfDesignEntry(filePath: string): string | null {
  const normalized = toForwardSlashes(filePath)
  const match = /^(.*)\/design\/[^/]+\/index\.html$/.exec(normalized)
  if (!match) {
    return null
  }
  const root = match[1] ?? ''
  return filePath.includes('\\') && !filePath.includes('/') ? root.replace(/\//g, '\\') : root
}

export function designDir(slug: string): string {
  return `${DESIGN_ROOT}/${slug}`
}

export function designEntryRelativePath(slug: string): string {
  return `${designDir(slug)}/${DESIGN_ENTRY_FILE}`
}

export function designManifestRelativePath(slug: string): string {
  return `${designDir(slug)}/${DESIGN_MANIFEST_FILE}`
}

export function designRunBriefRelativePath(slug: string): string {
  return `${DESIGN_WORK_DIR}/runs/${slug}.md`
}

/** A folder-safe slug from a title; falls back to `design`. */
export function slugifyDesignTitle(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '')
  return slug && !RESERVED_SLUGS.has(slug) ? slug : 'design'
}

/** The first free slug: `name`, then `name-2`, `name-3`… */
export function uniqueDesignSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) {
    return base
  }
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`
    if (!taken.has(candidate)) {
      return candidate
    }
  }
}

export function newDesignManifest(args: {
  title: string
  kind: DesignKind
  source: DesignManifest['source']
  now?: Date
}): DesignManifest {
  return {
    schemaVersion: 'forca-design/v1',
    title: args.title,
    kind: args.kind,
    createdAt: (args.now ?? new Date()).toISOString(),
    source: args.source,
    rounds: []
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads a manifest leniently: agents edit this file too, so bad fields fall back, never throw. */
export function parseDesignManifest(text: string, fallbackTitle: string): DesignManifest {
  let raw: unknown = null
  try {
    raw = JSON.parse(text)
  } catch {
    raw = null
  }
  const record = isRecord(raw) ? raw : {}
  const kind = DESIGN_KINDS.find((k) => k === record.kind) ?? 'prototype'
  const source =
    isRecord(record.source) &&
    record.source.type === 'chat-visual' &&
    typeof record.source.file === 'string'
      ? { type: 'chat-visual' as const, file: record.source.file }
      : { type: 'brief' as const }
  const rounds = Array.isArray(record.rounds)
    ? record.rounds.flatMap((round): DesignRound[] =>
        isRecord(round) && typeof round.n === 'number'
          ? [
              {
                n: round.n,
                at: typeof round.at === 'string' ? round.at : '',
                request: typeof round.request === 'string' ? round.request : ''
              }
            ]
          : []
      )
    : []
  return {
    schemaVersion: 'forca-design/v1',
    title:
      typeof record.title === 'string' && record.title.trim() ? record.title.trim() : fallbackTitle,
    kind,
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : '',
    source,
    rounds
  }
}

export function serializeDesignManifest(manifest: DesignManifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`
}

/** The placeholder page a new design shows until the agent writes the first round. */
export function designStarterHtml(title: string): string {
  const safeTitle = title.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`)
  return `<!doctype html>
${DESIGN_STARTER_MARKER}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center;
    font: 15px/1.5 system-ui, sans-serif; color: #888; }
</style>
</head>
<body>
<p>${safeTitle}: waiting for the first round.</p>
</body>
</html>
`
}

export function isDesignStarterHtml(html: string): boolean {
  return html.includes(DESIGN_STARTER_MARKER)
}
