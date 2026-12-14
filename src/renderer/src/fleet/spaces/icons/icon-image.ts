// Forca fork: a logo file from a project, made into a saved project icon. Small PNG and WebP files
// are kept as they are; anything else (SVG, JPEG, ICO, big files) is drawn into a small PNG.
import {
  MAX_REPO_ICON_DATA_URL_LENGTH,
  sanitizeRepoIcon,
  type RepoIcon
} from '../../../../../shared/repository/appearance/repo-icon'

/** Kept as is up to this size; every project's icon is saved in the app's settings file. */
export const ICON_AS_IS_MAX_BYTES = 32 * 1024
/** Files bigger than this are not read at all. */
export const ICON_READ_MAX_BYTES = 4 * 1024 * 1024
/** Drawn icons are this many pixels square: sharp at the dock's largest size on a 2x screen. */
export const ICON_RASTER_SIZE = 128
const DECODE_TIMEOUT_MS = 5_000

export function base64ByteLength(base64: string): number {
  const clean = base64.replace(/\s/g, '')
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0
  return Math.floor((clean.length * 3) / 4) - padding
}

/** A saved icon from a PNG or WebP data URI, or null when the app would refuse to save it. */
export function fileRepoIcon(dataUri: string, label: string): RepoIcon | null {
  if (dataUri.length > MAX_REPO_ICON_DATA_URL_LENGTH) {
    return null
  }
  return sanitizeRepoIcon({ type: 'image', src: dataUri, source: 'file', label }) ?? null
}

/** The file's bytes as a saved icon without redrawing, when it is a small PNG or WebP. */
export function iconAsIs(mimeType: string, base64: string, label: string): RepoIcon | null {
  if (mimeType !== 'image/png' && mimeType !== 'image/webp') {
    return null
  }
  if (base64ByteLength(base64) > ICON_AS_IS_MAX_BYTES) {
    return null
  }
  return fileRepoIcon(`data:${mimeType};base64,${base64.replace(/\s/g, '')}`, label)
}

export function imageMimeType(relativePath: string): string | null {
  const extension = relativePath.slice(relativePath.lastIndexOf('.') + 1).toLowerCase()
  switch (extension) {
    case 'png':
      return 'image/png'
    case 'webp':
      return 'image/webp'
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'ico':
      return 'image/x-icon'
    case 'svg':
      return 'image/svg+xml'
    default:
      return null
  }
}

function decode(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    const timer = window.setTimeout(() => settle(null), DECODE_TIMEOUT_MS)
    function settle(result: HTMLImageElement | null): void {
      window.clearTimeout(timer)
      image.onload = null
      image.onerror = null
      resolve(result)
    }
    image.onload = () => settle(image)
    image.onerror = () => settle(null)
    image.src = src
  })
}

/** Draws any image the browser can read (an SVG has no scripts in an <img>) into a square PNG. */
export async function rasterizeToPng(src: string, size = ICON_RASTER_SIZE): Promise<string | null> {
  const image = await decode(src)
  if (!image) {
    return null
  }
  // An SVG without width and height reports 0 or 150; the square box keeps its viewBox shape.
  const width = image.naturalWidth || size
  const height = image.naturalHeight || size
  const scale = Math.min(size / width, size / height)
  const drawWidth = Math.max(1, Math.round(width * scale))
  const drawHeight = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) {
    return null
  }
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, (size - drawWidth) / 2, (size - drawHeight) / 2, drawWidth, drawHeight)
  return canvas.toDataURL('image/png')
}

/** A file's content (base64, or SVG markup) as a saved project icon, or null if it can't be one. */
export async function repoIconFromFile(
  relativePath: string,
  file: { content: string; isBinary: boolean }
): Promise<RepoIcon | null> {
  const mimeType = imageMimeType(relativePath)
  if (!mimeType || !file.content) {
    return null
  }
  if (file.isBinary) {
    const asIs = iconAsIs(mimeType, file.content, relativePath)
    if (asIs) {
      return asIs
    }
  }
  const src =
    mimeType === 'image/svg+xml' && !file.isBinary
      ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(file.content)}`
      : `data:${mimeType};base64,${file.content.replace(/\s/g, '')}`
  const png = await rasterizeToPng(src)
  return png ? fileRepoIcon(png, relativePath) : null
}
