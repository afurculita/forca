// Forca fork: a wiki article's cover, after Wikiwand's (fleet/plans/wikipedia.md, "Images"). A
// wide banner under the title: the lead picture, and up to two more of the article's pictures as
// tiles beside it. A click opens the full-screen viewer at that picture. The infobox card then
// leaves its own copy of the lead picture out (reading-images.css).
import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingArticle } from './reading-article'
import { articleImages, coverImages } from './reading-images'
import { FallbackImage, openReadingImage } from './ReadingLightbox'
import './reading-images.css'

export function ReadingWikiCover({
  pageId,
  article
}: {
  pageId: string
  article: ReadingArticle
}): React.JSX.Element | null {
  const t = useTranslate()
  const cover = useMemo(() => coverImages(articleImages(article)), [article])
  if (cover.length === 0) {
    return null
  }
  return (
    <div
      data-reading-wiki-cover={
        cover.length === 1 ? 'single' : cover.length === 2 ? 'pair' : 'tiles'
      }
    >
      {cover.map((image, index) => (
        <button
          key={image.key}
          type="button"
          data-reading-cover-image={index === 0 ? 'lead' : 'tile'}
          aria-label={
            image.caption
              ? t('fleet.reading.images.openNamed', 'Open image: {{caption}}', {
                  caption: image.caption.slice(0, 120)
                })
              : t('fleet.reading.images.open', 'Open image')
          }
          onClick={() => openReadingImage(pageId, image.key)}
        >
          <FallbackImage image={image} which={index === 0 ? 'shown' : 'thumb'} eager />
        </button>
      ))}
    </div>
  )
}
