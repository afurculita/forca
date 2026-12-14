// Forca fork: the "Find icons" agent for one project. It looks, in order, for a logo file in the
// project, the website's favicon, the GitHub owner's avatar, then asks a cheap model for an icon and
// an emoji. It stops looking once it has a logo; the model's pick is always offered too.
import {
  faviconUrlFromWebsite,
  type RepoIcon
} from '../../../../../shared/repository/appearance/repo-icon'
import {
  ICON_AI_DESCRIPTION_CHARS,
  readmeForIconAi,
  type IconAiPick
} from '../../../../../shared/fleet/spaces-icons/icon-ai-pick'
import { ICON_SCAN_DIRS, rankIconFiles } from './icon-file-ranking'
import { readPackageJson, readTomlManifest, readmeWebsite } from './icon-homepage'

export type IconSuggestionKind = 'logo' | 'favicon' | 'github' | 'ai-icon' | 'ai-emoji'

/** One choice for a project. `detail` is the file path, website host, owner or the model's reason. */
export type IconSuggestion = { kind: IconSuggestionKind; icon: RepoIcon; detail: string }

export const MAX_ICON_SUGGESTIONS = 4
/** Logo files tried before giving up on the files (each may be redrawn). */
const LOGO_FILES_TRIED = 3

type DirEntry = { name: string; isDirectory: boolean }

export type IconFinderDeps = {
  /** The entries of a folder, relative to the project root ('' is the root). */
  listDir: (relativeDir: string) => Promise<readonly DirEntry[]>
  /** A text file's content, or null when it can't be read. */
  readText: (relativePath: string) => Promise<string | null>
  /** A logo file as a saved icon, or null when it is too big or not an image. */
  readImage: (relativePath: string) => Promise<RepoIcon | null>
  githubAvatar: () => Promise<RepoIcon | null>
  askAi: (about: { description: string; readme: string }) => Promise<IconAiPick | null>
}

export type ProjectIconFindings = {
  suggestions: IconSuggestion[]
  /** Why the model gave no pick, when it failed. */
  aiError?: string
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function settle<T>(work: Promise<T>, fallback: T): Promise<T> {
  try {
    return await work
  } catch {
    return fallback
  }
}

/** Every file in the folders a logo usually sits in, as paths relative to the root. */
async function iconFolderFiles(deps: IconFinderDeps, root: readonly DirEntry[]): Promise<string[]> {
  const listings = new Map<string, Promise<readonly DirEntry[]>>([['', Promise.resolve(root)]])
  const listing = (dir: string): Promise<readonly DirEntry[]> => {
    const known = listings.get(dir)
    if (known) {
      return known
    }
    const slash = dir.lastIndexOf('/')
    const parent = slash === -1 ? '' : dir.slice(0, slash)
    const name = dir.slice(slash + 1)
    // Only folders that exist are listed, so a project without them costs nothing.
    const next = listing(parent).then((entries) =>
      entries.some((entry) => entry.isDirectory && entry.name === name)
        ? settle(deps.listDir(dir), [])
        : []
    )
    listings.set(dir, next)
    return next
  }
  const files = await Promise.all(
    ICON_SCAN_DIRS.map(async (dir) =>
      (await listing(dir))
        .filter((entry) => !entry.isDirectory)
        .map((entry) => (dir ? `${dir}/${entry.name}` : entry.name))
    )
  )
  return files.flat()
}

async function findLogo(deps: IconFinderDeps, files: string[]): Promise<IconSuggestion | null> {
  for (const path of rankIconFiles(files).slice(0, LOGO_FILES_TRIED)) {
    const icon = await settle(deps.readImage(path), null)
    if (icon) {
      return { kind: 'logo', icon, detail: path }
    }
  }
  return null
}

type ProjectText = { homepage: string | null; description: string; readme: string }

function rootFile(root: readonly DirEntry[], pattern: RegExp): string | null {
  return root.find((entry) => !entry.isDirectory && pattern.test(entry.name))?.name ?? null
}

async function readProjectText(
  deps: IconFinderDeps,
  root: readonly DirEntry[]
): Promise<ProjectText> {
  const read = async (pattern: RegExp): Promise<string> => {
    const name = rootFile(root, pattern)
    return name ? ((await settle(deps.readText(name), null)) ?? '') : ''
  }
  const [packageJson, cargo, pyproject, readme] = await Promise.all([
    read(/^package\.json$/),
    read(/^Cargo\.toml$/),
    read(/^pyproject\.toml$/),
    read(/^readme(\.(md|markdown|rst|txt))?$/i)
  ])
  const manifests = [
    packageJson ? readPackageJson(packageJson) : null,
    cargo ? readTomlManifest(cargo) : null,
    pyproject ? readTomlManifest(pyproject) : null
  ]
  return {
    homepage:
      manifests.find((facts) => facts?.homepage)?.homepage ??
      (readme ? readmeWebsite(readme) : null),
    description: (manifests.find((facts) => facts?.description)?.description ?? '').slice(
      0,
      ICON_AI_DESCRIPTION_CHARS
    ),
    readme
  }
}

function faviconSuggestion(homepage: string | null): IconSuggestion | null {
  const src = homepage ? faviconUrlFromWebsite(homepage) : null
  if (!homepage || !src) {
    return null
  }
  return {
    kind: 'favicon',
    icon: { type: 'image', src, source: 'favicon' },
    detail: new URL(homepage).hostname
  }
}

function aiSuggestions(pick: IconAiPick | null): IconSuggestion[] {
  if (!pick) {
    return []
  }
  return [
    ...(pick.icon
      ? [
          {
            kind: 'ai-icon' as const,
            icon: { type: 'lucide' as const, name: pick.icon.name },
            detail: pick.icon.why
          }
        ]
      : []),
    ...(pick.emoji
      ? [
          {
            kind: 'ai-emoji' as const,
            icon: { type: 'emoji' as const, emoji: pick.emoji.emoji },
            detail: pick.emoji.why
          }
        ]
      : [])
  ]
}

export function sameIcon(a: RepoIcon, b: RepoIcon): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Up to four choices for one project, best first. Never throws: a failed step is skipped. */
export async function findProjectIcons(deps: IconFinderDeps): Promise<ProjectIconFindings> {
  const root = await settle(deps.listDir(''), [])
  const [logo, text] = await Promise.all([
    iconFolderFiles(deps, root).then((files) => findLogo(deps, files)),
    readProjectText(deps, root)
  ])
  const ai = deps
    .askAi({ description: text.description, readme: readmeForIconAi(text.readme) })
    .then(
      (pick): { pick: IconAiPick | null; error?: string } => ({ pick }),
      (error: unknown) => ({ pick: null, error: errorText(error) })
    )
  // A logo in the project is the confident answer; the website and GitHub are only fallbacks.
  const favicon = logo ? null : faviconSuggestion(text.homepage)
  const github =
    logo || favicon
      ? null
      : await settle(deps.githubAvatar(), null).then((icon) =>
          icon
            ? {
                kind: 'github' as const,
                icon,
                detail: icon.type === 'image' ? (icon.label ?? '') : ''
              }
            : null
        )
  const { pick, error } = await ai
  const suggestions: IconSuggestion[] = []
  for (const suggestion of [logo, favicon, github, ...aiSuggestions(pick)]) {
    if (suggestion && !suggestions.some((known) => sameIcon(known.icon, suggestion.icon))) {
      suggestions.push(suggestion)
    }
  }
  return {
    suggestions: suggestions.slice(0, MAX_ICON_SUGGESTIONS),
    ...(error ? { aiError: error } : {})
  }
}

/**
 * An owner avatar that several projects share (all of one person's repos) says nothing about the
 * project, so it moves behind the model's pick and is not chosen by default.
 */
export function demoteSharedAvatars(
  findings: ReadonlyMap<string, IconSuggestion[]>,
  sharedBy = 3
): Map<string, IconSuggestion[]> {
  const counts = new Map<string, number>()
  for (const suggestions of findings.values()) {
    for (const suggestion of suggestions) {
      if (suggestion.kind === 'github' && suggestion.icon.type === 'image') {
        counts.set(suggestion.icon.src, (counts.get(suggestion.icon.src) ?? 0) + 1)
      }
    }
  }
  const shared = (suggestion: IconSuggestion): boolean =>
    suggestion.kind === 'github' &&
    suggestion.icon.type === 'image' &&
    (counts.get(suggestion.icon.src) ?? 0) >= sharedBy
  return new Map(
    [...findings].map(([id, suggestions]) => [
      id,
      [...suggestions.filter((s) => !shared(s)), ...suggestions.filter(shared)]
    ])
  )
}

/** The projects the finder looks at: those without an icon, or all of them when asked. */
export function projectsToScan<R extends { repoIcon?: RepoIcon | null }>(
  repos: readonly R[],
  includeWithIcons: boolean
): R[] {
  return includeWithIcons ? [...repos] : repos.filter((repo) => !repo.repoIcon)
}
