// Forca fork: the "Find icons" agent for one project. It looks, in order, for a logo file in the
// project (or its sub-projects and app icon sets), the website's favicon, the GitHub owner's avatar, then asks a cheap model for an icon and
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
import {
  ICON_SCAN_DIRS,
  MONOREPO_DIRS,
  SUBPROJECT_SCAN_DIRS,
  isProjectFolder,
  isXcodeTargetFolder,
  rankIconFiles
} from './icon-file-ranking'
import { readPackageJson, readTomlManifest, readmeWebsite } from './icon-homepage'

export type IconSuggestionKind = 'logo' | 'favicon' | 'github' | 'ai-icon' | 'ai-emoji'

/** One choice for a project. `detail` is the file path, website host, owner or the model's reason. */
export type IconSuggestion = { kind: IconSuggestionKind; icon: RepoIcon; detail: string }

export const MAX_ICON_SUGGESTIONS = 4
/** Logo files offered, each from its own folder. */
const MAX_LOGOS = 3
/** Folders whose best file is tried before giving up (each file may be redrawn). */
const LOGO_FOLDERS_TRIED = 5
/** Sub-projects looked into, so a big monorepo stays quick. */
const MAX_SUBPROJECTS = 16
/** Folders an iPhone or Mac app's Xcode targets sit in, inside a project or sub-project. */
const APPLE_DIRS = ['ios', 'macos']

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

type Listing = (relativeDir: string) => Promise<readonly DirEntry[]>

/** Lists each folder once, and only when its parent shows it exists, so missing ones cost nothing. */
function folderListing(deps: IconFinderDeps, root: readonly DirEntry[]): Listing {
  const listings = new Map<string, Promise<readonly DirEntry[]>>([['', Promise.resolve(root)]])
  const listing: Listing = (dir) => {
    const known = listings.get(dir)
    if (known) {
      return known
    }
    const slash = dir.lastIndexOf('/')
    const parent = slash === -1 ? '' : dir.slice(0, slash)
    const name = dir.slice(slash + 1)
    const next = listing(parent).then((entries) =>
      entries.some((entry) => entry.isDirectory && entry.name === name)
        ? settle(deps.listDir(dir), [])
        : []
    )
    listings.set(dir, next)
    return next
  }
  return listing
}

function childFolders(
  entries: readonly DirEntry[],
  parent: string,
  keep: (name: string) => boolean = isProjectFolder
): string[] {
  return entries
    .filter((entry) => entry.isDirectory && keep(entry.name))
    .map((entry) => (parent ? `${parent}/${entry.name}` : entry.name))
}

/** Top-level folders like web/ or native/, and the folders under apps/ or packages/. */
async function subprojects(root: readonly DirEntry[], listing: Listing): Promise<string[]> {
  const top = root.filter((entry) => entry.isDirectory)
  const nested = await Promise.all(
    top
      .filter((entry) => MONOREPO_DIRS.has(entry.name))
      .map(async (entry) => childFolders(await listing(entry.name), entry.name))
  )
  return [
    ...childFolders(
      top.filter((entry) => !MONOREPO_DIRS.has(entry.name)),
      ''
    ),
    ...nested.flat()
  ].slice(0, MAX_SUBPROJECTS)
}

/**
 * Xcode app icon sets: <target>/Assets.xcassets/AppIcon.appiconset, with the target at the root
 * (a Mac or iPhone app) or under ios/ or macos/ (React Native, Expo, Flutter, Capacitor).
 */
async function appIconSets(subprojectDirs: readonly string[], listing: Listing): Promise<string[]> {
  const parents = [
    '',
    ...['', ...subprojectDirs].flatMap((base) =>
      APPLE_DIRS.map((dir) => (base ? `${base}/${dir}` : dir))
    )
  ]
  const found = await Promise.all(
    parents.map(async (parent) => {
      const targets = childFolders(await listing(parent), parent, isXcodeTargetFolder)
      const sets = await Promise.all(
        targets.map(async (target) =>
          (await listing(target))
            .filter((entry) => entry.isDirectory && entry.name.endsWith('.xcassets'))
            .map((entry) => `${target}/${entry.name}/AppIcon.appiconset`)
        )
      )
      return sets.flat()
    })
  )
  return found.flat()
}

/** Every file in the folders a logo usually sits in, as paths relative to the root. */
async function iconFolderFiles(deps: IconFinderDeps, root: readonly DirEntry[]): Promise<string[]> {
  const listing = folderListing(deps, root)
  const bases = await subprojects(root, listing)
  const dirs = new Set<string>(ICON_SCAN_DIRS)
  for (const base of bases) {
    for (const dir of SUBPROJECT_SCAN_DIRS) {
      dirs.add(dir ? `${base}/${dir}` : base)
    }
  }
  for (const dir of await appIconSets(bases, listing)) {
    dirs.add(dir)
  }
  const files = await Promise.all(
    [...dirs].map(async (dir) =>
      (await listing(dir))
        .filter((entry) => !entry.isDirectory)
        .map((entry) => (dir ? `${dir}/${entry.name}` : entry.name))
    )
  )
  return files.flat()
}

function folderOf(path: string): string {
  return path.slice(0, Math.max(0, path.lastIndexOf('/')))
}

/** The best logo files, at most one per folder, so an old logo and the real app icon both show. */
async function findLogos(deps: IconFinderDeps, files: string[]): Promise<IconSuggestion[]> {
  const logos: IconSuggestion[] = []
  const folders = new Set<string>()
  for (const path of rankIconFiles(files)) {
    if (logos.length >= MAX_LOGOS) {
      break
    }
    if (folders.has(folderOf(path)) || folders.size >= LOGO_FOLDERS_TRIED) {
      continue
    }
    folders.add(folderOf(path))
    const icon = await settle(deps.readImage(path), null)
    if (icon) {
      logos.push({ kind: 'logo', icon, detail: path })
    } else {
      // A file that can't be drawn leaves its folder open for the next one.
      folders.delete(folderOf(path))
    }
  }
  return logos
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
  const [logos, text] = await Promise.all([
    iconFolderFiles(deps, root).then((files) => findLogos(deps, files)),
    readProjectText(deps, root)
  ])
  const ai = deps
    .askAi({ description: text.description, readme: readmeForIconAi(text.readme) })
    .then(
      (pick): { pick: IconAiPick | null; error?: string } => ({ pick }),
      (error: unknown) => ({ pick: null, error: errorText(error) })
    )
  // A logo in the project is the confident answer; the website and GitHub are only fallbacks.
  const logo = logos.length > 0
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
  for (const suggestion of [...logos, favicon, github, ...aiSuggestions(pick)]) {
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
