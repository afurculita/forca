// Forca fork: a wiki article's cover, after Wikiwand's (fleet/plans/wikipedia.md, "Images"). A
// wide banner under the title: the lead picture, and up to two more of the article's pictures as
// tiles beside it. A click opens the full-screen viewer at that picture. The infobox card then
// leaves its own copy of the lead picture out (reading-images.css). A place gets a map as the last
// tile, or as the whole banner when it has no picture big enough; a click opens it on OpenStreetMap.
import { useMemo } from 'react'
import { MapPin } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingArticle } from './reading-article'
import { articleImages, coverImages } from './reading-images'
import { placeLink, useWikiMap } from './reading-wiki-map'
import { FallbackImage, openReadingImage } from './ReadingLightbox'
import type { OnLink } from './ReadingLinkedText'
import './reading-images.css'

export function ReadingWikiCover({
  pageId,
  article,
  onLink
}: {
  pageId: string
  article: ReadingArticle
  onLink: OnLink
}): React.JSX.Element | null {
  const t = useTranslate()
  const pictures = useMemo(() => coverImages(articleImages(article)), [article])
  const place = article.wiki?.place ?? null
  // Alone, the map is the wide banner; beside pictures, a tile.
  const alone = pictures.length === 0
  const map = useWikiMap(pageId, place, alone ? 800 : 420, alone ? 350 : 380)
  const cover = map ? pictures.slice(0, 2) : pictures
  const count = cover.length + (map ? 1 : 0)
  if (count === 0) {
    return null
  }
  return (
    <div
      data-reading-wiki-cover={
        alone ? 'map' : count === 1 ? 'single' : count === 2 ? 'pair' : 'tiles'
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
      {map && place ? (
        <button
          type="button"
          data-reading-cover-image="map"
          aria-label={t('fleet.reading.images.map', 'Open the map')}
          onClick={() => onLink(placeLink(place))}
        >
          <img src={map} alt="" draggable={false} />
          <MapPin aria-hidden data-reading-cover-pin="" />
          <span data-reading-cover-credit="">
            {t('fleet.reading.images.mapCredit', '© OpenStreetMap')}
          </span>
        </button>
      ) : null}
    </div>
  )
}
