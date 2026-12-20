// Forca fork: which files in a project look like its logo or app icon, best first.

/** Folders a logo usually sits in, relative to the project root ('' is the root). */
export const ICON_SCAN_DIRS = [
  '',
  'public',
  'public/assets',
  'public/images',
  'public/img',
  'assets',
  'assets/images',
  'static',
  'static/images',
  'images',
  'img',
  'resources',
  'resources/build',
  'build',
  'src/assets',
  'src/app',
  'app',
  'src-tauri/icons',
  'branding',
  'android/app/src/main/res/mipmap-xxxhdpi',
  'docs',
  '.github'
] as const

/**
 * Folders looked at inside each sub-project: a top-level folder like web/ or native/, or a folder
 * under apps/ or packages/. Many projects keep their site and their phone app one level down.
 */
export const SUBPROJECT_SCAN_DIRS = [
  '',
  'public',
  'public/assets',
  'public/images',
  'assets',
  'assets/images',
  'static',
  'src/assets',
  'resources',
  'resources/build',
  'src-tauri/icons',
  'android/app/src/main/res/mipmap-xxxhdpi'
] as const

/** Folders whose sub-folders are each a sub-project. */
export const MONOREPO_DIRS = new Set(['apps', 'packages', 'projects', 'services'])

/** Top-level folders that never hold a sub-project's logo. */
const NOT_SUBPROJECTS = new Set([
  'node_modules',
  'doc',
  'test',
  'tests',
  '__tests__',
  'e2e',
  'scripts',
  'vendor',
  'dist',
  'out',
  'target',
  'coverage',
  'tmp',
  'examples',
  'fixtures',
  'pods',
  'deriveddata'
])

/** Root folders the root scan already covers, so they are not looked at again as sub-projects. */
const ROOT_SCANNED = new Set(ICON_SCAN_DIRS.map((dir) => dir.split('/')[0]))

/** Whether a top-level folder could be a sub-project with its own logo. */
export function isProjectFolder(name: string): boolean {
  return isXcodeTargetFolder(name) && !ROOT_SCANNED.has(name.toLowerCase())
}

/** Whether a folder could be an Xcode target holding an asset catalog (Capacitor's is ios/App). */
export function isXcodeTargetFolder(name: string): boolean {
  const lower = name.toLowerCase()
  return (
    !name.startsWith('.') &&
    !NOT_SUBPROJECTS.has(lower) &&
    lower !== 'build' &&
    !/\.(xcodeproj|xcworkspace)$/.test(lower)
  )
}

const EXTENSION_SCORE: Record<string, number> = {
  svg: 8,
  png: 6,
  webp: 4,
  ico: -6,
  jpg: -4,
  jpeg: -4
}

const DIR_SCORE: Record<string, number> = {
  '': 0,
  public: 3,
  assets: 2,
  static: 1,
  resources: 3,
  'resources/build': 4,
  build: 2,
  'src-tauri/icons': 3,
  branding: 3,
  docs: -6,
  '.github': -4
}

// Logos for a light or dark page, wordmarks and banners draw badly in a 16px square.
const PENALTY_WORDS = new Set([
  'dark',
  'light',
  'white',
  'black',
  'mono',
  'text',
  'wordmark',
  'banner',
  'header',
  'screenshot',
  'social',
  'preview',
  'cover',
  'hero',
  'splash',
  'og',
  'card',
  'full',
  'horizontal',
  'wide',
  'small',
  'tiny',
  'mask',
  'outline',
  'tinted'
])

/** App icon set variants that are not the normal icon. */
const APP_ICON_VARIANTS = new Set(['dark', 'tinted', 'mono', 'monochrome'])

function stemScore(stem: string): number | null {
  if (stem === 'logo' || stem === 'logomark' || stem === 'mark') {
    return 100
  }
  if (stem === 'icon' || stem === 'app-icon' || stem === 'appicon' || stem === 'app_icon') {
    return 92
  }
  if (stem === 'ic_launcher' || stem === 'ic_launcher_round') {
    return 88
  }
  if (stem === 'apple-touch-icon' || stem.startsWith('apple-touch-icon')) {
    return 80
  }
  if (/^android-chrome-\d+x\d+$/.test(stem) || /^icon-\d+(x\d+)?$/.test(stem)) {
    return 78
  }
  if (stem === 'favicon') {
    return 72
  }
  if (/(^|[-_.])logo([-_.]|$)/.test(stem) || /(^|[-_.])icon([-_.]|$)/.test(stem)) {
    return 70
  }
  if (stem.includes('logo')) {
    return 55
  }
  return null
}

function sizeBonus(stem: string): number {
  const match = /(\d{2,4})(?:x\d{2,4})?/.exec(stem)
  if (!match) {
    return 0
  }
  const pixels = Number(match[1])
  return pixels >= 128 ? 6 : pixels >= 64 ? 3 : -3
}

/** A folder's score; a sub-project's folder (web/public) scores like the root one (public). */
function dirScore(dir: string): number {
  const exact = DIR_SCORE[dir]
  if (exact !== undefined) {
    return exact
  }
  let best: string | null = null
  for (const key of Object.keys(DIR_SCORE)) {
    if (key && dir.endsWith(`/${key}`) && (!best || key.length > best.length)) {
      best = key
    }
  }
  return best ? (DIR_SCORE[best] ?? 0) : 0
}

/** An image in an Xcode app icon set is the app's real icon, whatever the file is called. */
function appIconScore(stem: string, extension: string): number | null {
  if (extension !== 'png') {
    return null
  }
  const variant = stem.split(/[-_.@\s]+/).some((word) => APP_ICON_VARIANTS.has(word))
  return 98 + EXTENSION_SCORE.png + sizeBonus(stem) - (variant ? 30 : 0)
}

/** A score for a relative path, or null when it is not a logo or icon file. */
export function iconFileScore(relativePath: string): number | null {
  const slash = relativePath.lastIndexOf('/')
  const dir = slash === -1 ? '' : relativePath.slice(0, slash)
  const fileName = relativePath.slice(slash + 1).toLowerCase()
  const dot = fileName.lastIndexOf('.')
  if (dot <= 0) {
    return null
  }
  const extension = fileName.slice(dot + 1)
  const extensionScore = EXTENSION_SCORE[extension]
  if (extensionScore === undefined) {
    // .icns and .gif are skipped: the browser can't draw the first, the second is rarely a logo.
    return null
  }
  const stem = fileName.slice(0, dot)
  if (dir.endsWith('.appiconset')) {
    return appIconScore(stem, extension)
  }
  const base = stemScore(stem)
  if (base === null) {
    return null
  }
  const penalty = stem.split(/[-_.@\s]+/).some((word) => PENALTY_WORDS.has(word)) ? 30 : 0
  const score = base + extensionScore + dirScore(dir) + sizeBonus(stem) - penalty
  return score >= 40 ? score : null
}

/** Logo and icon files, best first; ties keep the shallower path. */
export function rankIconFiles(relativePaths: readonly string[]): string[] {
  return relativePaths
    .flatMap((path) => {
      const score = iconFileScore(path)
      return score === null ? [] : [{ path, score }]
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.path.split('/').length - b.path.split('/').length ||
        a.path.localeCompare(b.path)
    )
    .map((entry) => entry.path)
}
