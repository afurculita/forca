// Forca fork: which files in a project look like its logo or app icon, best first.

/** Folders a logo usually sits in, relative to the project root ('' is the root). */
export const ICON_SCAN_DIRS = [
  '',
  'public',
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
  'docs',
  '.github'
] as const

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
  'outline'
])

function stemScore(stem: string): number | null {
  if (stem === 'logo' || stem === 'logomark' || stem === 'mark') {
    return 100
  }
  if (stem === 'icon' || stem === 'app-icon' || stem === 'appicon' || stem === 'app_icon') {
    return 92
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
  const base = stemScore(stem)
  if (base === null) {
    return null
  }
  const penalty = stem.split(/[-_.@\s]+/).some((word) => PENALTY_WORDS.has(word)) ? 30 : 0
  const score = base + extensionScore + (DIR_SCORE[dir] ?? 0) + sizeBonus(stem) - penalty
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
