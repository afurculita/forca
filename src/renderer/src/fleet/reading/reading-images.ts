// Forca fork: the images of a reading view, shown large and sharp (fleet/plans/reading-mode.md,
// "Images"). A page often shows a small thumbnail; the view asks for a bigger copy: the page's
// own srcset, or on Wikimedia a larger thumbnail of the same file (never larger than the file).
import type { ReadingArticle, ReadingBlock } from './reading-article'

/** Wikimedia thumbnail widths that are always made; other widths can be refused. */
const WIKIMEDIA_WIDTHS = [330, 500, 960, 1280, 1920] as const
// A thumbnail on Wikimedia's file host, or on the thumbnail host Wikipedia uses since 2025. Wikipedia
// adds tracking words after the name (`?utm_source=...`); they are dropped.
const THUMB =
  /^https:\/\/(upload|thumb)\.wikimedia\.org(\/.+?)\/thumb\/(.+)\/(\d+)px-([^/?#]+)(?:[?#].*)?$/
/** Originals an <img> can show. */
const SHOWABLE = /\.(jpe?g|png|gif|svg|webp)$/i
/** Under this width an image is an icon, flag or logo: it keeps its own size. */
export const SMALL_IMAGE_PX = 160

/** The original file behind a Wikimedia thumbnail (always on the file host), when an <img> can show it. */
function wikimediaOriginal(url: string): string | null {
  const match = THUMB.exec(url)
  return match && SHOWABLE.test(match[3])
    ? `https://upload.wikimedia.org${match[2]}/${match[3]}`
    : null
}

/**
 * The same Wikimedia image at about `want` px wide: the original file when it is not wider than
 * that, else the nearest standard thumbnail on the same host. Null for any other address.
 */
export function wikimediaAt(url: string, fileWidth: number, want: number): string | null {
  const match = THUMB.exec(url)
  if (!match) {
    return null
  }
  const [, host, root, path, , name] = match
  if (fileWidth > 0 && fileWidth <= want) {
    // A TIFF or PDF original cannot show in an <img>; its own thumbnail is the best there is.
    return wikimediaOriginal(url)
  }
  const width = WIKIMEDIA_WIDTHS.find((step) => step >= want) ?? WIKIMEDIA_WIDTHS.at(-1)
  return `https://${host}.wikimedia.org${root}/thumb/${path}/${width}px-${name}`
}

export type ReadingImage = {
  /** The image as the page showed it: the last fallback when a bigger copy fails. */
  key: string
  /** Sharp enough for a picture beside the text or the cover's lead, on a Retina screen. */
  shown: string
  /** For the full-screen viewer. */
  full: string
  /** For a tile: a gallery picture or a small cover tile. */
  thumb: string
  caption: string
  link: string
  width: number
  height: number
}

export type ImageSize = 'shown' | 'full' | 'thumb'

/**
 * The addresses to try in order: the wanted copy, then (on Wikimedia) the original file, which is
 * there when a thumbnail wider than the file is refused, then the page's own copy.
 */
export function imageChain(image: ReadingImage, size: ImageSize): string[] {
  const chain = [image[size], wikimediaOriginal(image.key), image.key]
  return chain.filter((url, index): url is string => !!url && chain.indexOf(url) === index)
}

function wikiImage(src: string, width: number, height: number, big?: string): ReadingImage {
  return {
    key: src,
    shown: wikimediaAt(src, width, 960) ?? big ?? src,
    full: wikimediaAt(src, width, 1920) ?? big ?? src,
    thumb: wikimediaAt(src, width, 500) ?? big ?? src,
    caption: '',
    link: '',
    width,
    height
  }
}

/** A figure's sources for the column, a tile and the viewer. */
export function imageOf(block: ReadingBlock): ReadingImage | null {
  if (!block.src) {
    return null
  }
  return {
    ...wikiImage(block.src, block.width ?? 0, block.height ?? 0, block.big),
    caption: block.text,
    link: block.link ?? ''
  }
}

/** Every image of the article in page order, a wiki's infobox image first; icons left out. */
export function articleImages(article: ReadingArticle): ReadingImage[] {
  const images: ReadingImage[] = []
  const facts = article.wiki?.facts
  if (facts?.image) {
    images.push({
      ...wikiImage(facts.image, facts.imageWidth ?? 0, 0),
      caption: facts.caption,
      link: facts.imageLink ?? ''
    })
  }
  for (const block of article.blocks) {
    const image = block.kind === 'figure' ? imageOf(block) : null
    const small = image && image.width > 0 && image.width < SMALL_IMAGE_PX
    if (image && !small && !images.some((known) => known.key === image.key)) {
      images.push(image)
    }
  }
  return images
}

/** Under this width a lead picture would blur across the cover; the cover is left out. */
const COVER_MIN_PX = 400

/**
 * A wiki's cover, like Wikiwand's: the lead picture and up to two more as tiles beside it. Empty
 * when the lead is too small to fill it.
 */
export function coverImages(images: ReadingImage[]): ReadingImage[] {
  const lead = images[0]
  if (!lead || (lead.width > 0 && lead.width < COVER_MIN_PX)) {
    return []
  }
  const tiles = images.slice(1).filter((image) => !image.width || image.width >= COVER_MIN_PX)
  return [lead, ...tiles.slice(0, 2)]
}
