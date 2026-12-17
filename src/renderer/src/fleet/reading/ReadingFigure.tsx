// Forca fork: a figure in the reading view, large and sharp (fleet/plans/reading-mode.md, "Images").
// Wide images fill the column; tall ones stand up to most of the window's height; icons, flags and
// logos keep their own size; a wiki gallery's pictures are tiles. In the wiki view figures float
// beside the text, as on Wikiwand (reading-images.css). A click opens the full-screen viewer.
import { Maximize2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingBlock } from './reading-article'
import { imageOf, SMALL_IMAGE_PX } from './reading-images'
import { READING_SANS } from './reading-theme'
import { FallbackImage, openReadingImage } from './ReadingLightbox'
import './reading-images.css'

export function ReadingFigure({
  block,
  data
}: {
  block: ReadingBlock
  data: { 'data-reading-block'?: string }
}): React.JSX.Element {
  const t = useTranslate()
  const image = imageOf(block)
  const small = image !== null && image.width > 0 && image.width < SMALL_IMAGE_PX
  const ratio = image && image.width && image.height ? image.width / image.height : 0
  const shape = block.gallery
    ? 'tile'
    : small
      ? 'small'
      : ratio > 0 && ratio < 0.95
        ? 'tall'
        : 'wide'
  // An icon or flag (48px or less): its alt text is no caption.
  const icon = small && image.width <= 48 && image.height > 0 && image.height <= 48
  const caption =
    block.text && !icon ? (
      <figcaption style={{ fontFamily: READING_SANS }}>{block.text}</figcaption>
    ) : null
  if (!image || (small && !block.gallery)) {
    return (
      <figure {...data} data-reading-figure="small">
        {image ? <FallbackImage image={image} which="shown" /> : null}
        {caption}
      </figure>
    )
  }
  return (
    <figure {...data} data-reading-figure={shape}>
      <button
        type="button"
        data-reading-figure-open=""
        aria-label={
          block.text
            ? t('fleet.reading.images.openNamed', 'Open image: {{caption}}', {
                caption: block.text.slice(0, 120)
              })
            : t('fleet.reading.images.open', 'Open image')
        }
        onClick={(event) => {
          const view = event.currentTarget.closest<HTMLElement>('[data-reading-view]')
          const pageId = view?.dataset.readingPage
          if (pageId) {
            openReadingImage(pageId, image.key)
          }
        }}
      >
        <FallbackImage
          image={image}
          which={shape === 'tile' ? 'thumb' : 'shown'}
          // A wide image never grows past its own size, so it stays sharp.
          style={shape === 'wide' && image.width ? { maxWidth: `${image.width}px` } : undefined}
        />
        <span data-reading-figure-expand="" aria-hidden>
          <Maximize2 className="size-3.5" />
        </span>
      </button>
      {caption}
    </figure>
  )
}
