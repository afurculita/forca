// Forca fork: the images of a reading view, shown large and sharp (fleet/plans/reading-mode.md,
// "Images"). A page often shows a small thumbnail; the view asks for a bigger copy: the page's
// own srcset, or on Wikimedia a larger thumbnail of the same file (never larger than the file).
import type { ReadingArticle, ReadingBlock } from './reading-article'

/** Wikimedia thumbnail widths that are always made; other widths can be refused. */
const WIKIMEDIA_WIDTHS = [330, 500, 960, 1280, 1920] as const
const THUMB = /^(https:\/\/upload\.wikimedia\.org\/.+?)\/thumb\/(.+)\/(\d+)px-([^/]+)$/
/** Originals an <img> can show. */
const SHOWABLE = /\.(jpe?g|png|gif|svg|webp)$/i
/** Under this width an image is an icon, flag or logo: it keeps its own size. */
export const SMALL_IMAGE_PX = 160

/**
 * The same Wikimedia image at about `want` px wide: the original file when it is not wider than
 * that, else the nearest standard thumbnail. Null for any other address.
 */
export function wikimediaAt(url: string, fileWidth: number, want: number): string | null {
  const match = THUMB.exec(url)
  if (!match) {
    return null
  }
  const [, root, path, , name] = match
  if (fileWidth > 0 && fileWidth <= want) {
    // A TIFF or PDF original cannot show in an <img>; its own thumbnail is the best there is.
    return SHOWABLE.test(path) ? `${root}/${path}` : null
  }
  const width = WIKIMEDIA_WIDTHS.find((step) => step >= want) ?? WIKIMEDIA_WIDTHS.at(-1)
  return `${root}/thumb/${path}/${width}px-${name}`
}

export type ReadingImage = {
  /** The image as the page showed it: the fallback when a bigger copy fails. */
  key: string
  /** Sharp enough for the article column. */
  shown: string
  /** For the full-screen viewer. */
  full: string
  caption: string
  link: string
  width: number
  height: number
}

/** A figure's sources for the column and the viewer. */
export function imageOf(block: ReadingBlock): ReadingImage | null {
  const src = block.src
  if (!src) {
    return null
  }
  const width = block.width ?? 0
  return {
    key: src,
    shown: wikimediaAt(src, width, 1280) ?? block.big ?? src,
    full: wikimediaAt(src, width, 1920) ?? block.big ?? src,
    caption: block.text,
    link: block.link ?? '',
    width,
    height: block.height ?? 0
  }
}

/** Every image of the article in page order, a wiki's infobox image first; icons left out. */
export function articleImages(article: ReadingArticle): ReadingImage[] {
  const images: ReadingImage[] = []
  const facts = article.wiki?.facts
  if (facts?.image) {
    images.push({
      key: facts.image,
      shown: wikimediaAt(facts.image, 0, 960) ?? facts.image,
      full: wikimediaAt(facts.image, 0, 1920) ?? facts.image,
      caption: facts.caption,
      link: '',
      width: 0,
      height: 0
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
