// Forca fork: the full-screen image viewer of a reading view (fleet/plans/reading-mode.md, "Images").
// Like Wikipedia's Media Viewer and Wikiwand: the image as large as the window allows, its caption,
// "3 of 12", ← and → through every image of the article, a strip of all of them, a click to see it
// at full size, and a link to the image's page. On a wiki it names the author and license. Esc closes.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, ExternalLink, Images, X } from 'lucide-react'
import { create } from 'zustand'
import { useTranslate } from '@/i18n/use-translate'
import type { ReadingArticle } from './reading-article'
import { useImageCredit } from './reading-image-credit'
import { useWheelZoom } from './reading-lightbox-zoom'
import { articleImages, imageChain, type ImageSize, type ReadingImage } from './reading-images'
import { READING_SANS } from './reading-theme'
import type { OnLink } from './ReadingLinkedText'
import './reading-images.css'

/** The image open in the viewer: its page and its key (the image as the page showed it). */
export const useReadingLightbox = create<{ at: { pageId: string; key: string } | null }>(() => ({
  at: null
}))

export function openReadingImage(pageId: string, key: string): void {
  useReadingLightbox.setState({ at: { pageId, key } })
}

function close(): void {
  useReadingLightbox.setState({ at: null })
}

/** An image that falls back to the original file, then the page's own copy, when one fails. */
export function FallbackImage({
  image,
  which,
  eager,
  className,
  style
}: {
  image: ReadingImage
  which: ImageSize
  eager?: boolean
  className?: string
  style?: React.CSSProperties
}): React.JSX.Element {
  const chain = imageChain(image, which)
  const [failed, setFailed] = useState({ from: '', count: 0 })
  const at = failed.from === chain[0] ? failed.count : 0
  const src = chain[Math.min(at, chain.length - 1)]
  return (
    <img
      src={src}
      alt={image.caption}
      width={image.width || undefined}
      height={image.height || undefined}
      loading={which === 'full' || eager ? undefined : 'lazy'}
      referrerPolicy="no-referrer"
      draggable={false}
      className={className}
      style={style}
      onError={() => {
        if (at < chain.length - 1) {
          setFailed({ from: chain[0], count: at + 1 })
        }
      }}
    />
  )
}

/** "Images (n)": opens the viewer at the first image. Only for articles with two or more. */
export function ReadingImagesButton({
  pageId,
  article
}: {
  pageId: string
  article: ReadingArticle
}): React.JSX.Element | null {
  const t = useTranslate()
  const images = useMemo(() => articleImages(article), [article])
  if (images.length < 2) {
    return null
  }
  const label = t('fleet.reading.images.all', 'Images ({{count}})', { count: images.length })
  return (
    <button
      type="button"
      data-reading-images-button=""
      aria-label={label}
      title={label}
      onClick={() => openReadingImage(pageId, images[0].key)}
    >
      <Images aria-hidden className="size-3.5" />
      <span>{images.length}</span>
    </button>
  )
}

export function ReadingLightbox({
  pageId,
  article,
  onLink
}: {
  pageId: string
  article: ReadingArticle
  onLink: OnLink
}): React.JSX.Element | null {
  const at = useReadingLightbox((s) => (s.at?.pageId === pageId ? s.at.key : null))
  const images = useMemo(() => articleImages(article), [article])
  const index = at === null ? -1 : images.findIndex((image) => image.key === at)
  // The infobox image is not a block; clicks on it open the viewer too.
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      const img = event.target instanceof HTMLImageElement ? event.target : null
      const view = img?.closest<HTMLElement>('[data-reading-view]')
      if (img && view?.dataset.readingPage === pageId && img.closest('[data-reading-wiki-image]')) {
        const key = img.getAttribute('src') ?? ''
        if (images.some((image) => image.key === key)) {
          openReadingImage(pageId, key)
        }
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [pageId, images])
  if (index < 0) {
    return null
  }
  return <Viewer images={images} index={index} pageId={pageId} onLink={onLink} />
}

function Viewer({
  images,
  index,
  pageId,
  onLink
}: {
  images: ReadingImage[]
  index: number
  pageId: string
  onLink: OnLink
}): React.JSX.Element {
  const t = useTranslate()
  const [zoomed, setZoomed] = useState(false)
  const frame = useRef<HTMLDivElement | null>(null)
  const stage = useRef<HTMLDivElement | null>(null)
  const picture = useRef<HTMLButtonElement | null>(null)
  const image = images[index]
  const many = images.length > 1
  const credit = useImageCredit(pageId, image.link)
  // The wheel and a pinch zoom while the picture fits the window; Z (full size) scrolls instead.
  const pinch = useWheelZoom(stage, picture, !zoomed, `${image.key}|${zoomed}`)
  const scaled = pinch.zoom.scale > 1
  const go = (step: number): void => {
    const next = images[(index + step + images.length) % images.length]
    setZoomed(false)
    openReadingImage(pageId, next.key)
  }
  useEffect(() => {
    const before = document.activeElement
    frame.current?.focus()
    return () => {
      if (before instanceof HTMLElement) {
        before.focus({ preventScroll: true })
      }
    }
  }, [])
  useEffect(() => {
    const step = (by: number): void => {
      setZoomed(false)
      openReadingImage(pageId, images[(index + by + images.length) % images.length].key)
    }
    const onKey = (event: KeyboardEvent): void => {
      const keys: Record<string, () => void> = {
        Escape: close,
        ArrowLeft: () => step(-1),
        ArrowRight: () => step(1),
        z: () => setZoomed((now) => !now)
      }
      const run = keys[event.key]
      if (run) {
        // The viewer owns these keys: Escape must not leave the reading view too.
        event.preventDefault()
        event.stopPropagation()
        run()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [images, index, pageId])
  // The next and previous images load before they are asked for.
  useEffect(() => {
    for (const step of [1, -1]) {
      const near = images[(index + step + images.length) % images.length]
      if (near) {
        const preload = new Image()
        preload.referrerPolicy = 'no-referrer'
        preload.src = near.full
      }
    }
  }, [images, index])
  return createPortal(
    <div
      ref={frame}
      role="dialog"
      aria-modal="true"
      aria-label={image.caption || t('fleet.reading.images.viewer', 'Image')}
      tabIndex={-1}
      data-reading-lightbox=""
      data-zoomed={zoomed ? '' : undefined}
      style={{ fontFamily: READING_SANS }}
    >
      <div data-reading-lightbox-bar="">
        <span data-reading-lightbox-count="">
          {many
            ? t('fleet.reading.images.count', '{{at}} of {{count}}', {
                at: index + 1,
                count: images.length
              })
            : null}
        </span>
        <span className="flex items-center gap-1">
          {image.link ? (
            <button
              type="button"
              data-reading-lightbox-page=""
              onClick={() => {
                close()
                onLink(image.link)
              }}
            >
              <ExternalLink aria-hidden className="size-3.5" />
              {t('fleet.reading.images.page', 'Image page')}
            </button>
          ) : null}
          <button
            type="button"
            data-reading-lightbox-close=""
            aria-label={t('fleet.reading.images.close', 'Close')}
            onClick={close}
          >
            <X aria-hidden className="size-4" />
          </button>
        </span>
      </div>
      <div ref={stage} data-reading-lightbox-stage="">
        {/* The dark area: a click there closes, like Escape. */}
        <button
          type="button"
          tabIndex={-1}
          data-reading-lightbox-backdrop=""
          aria-label={t('fleet.reading.images.close', 'Close')}
          onClick={close}
        />
        <button
          type="button"
          ref={picture}
          data-reading-lightbox-zoom=""
          data-scaled={scaled ? '' : undefined}
          aria-label={
            zoomed || scaled
              ? t('fleet.reading.images.fit', 'Fit to the window')
              : t('fleet.reading.images.zoom', 'Full size')
          }
          style={
            scaled
              ? {
                  transform: `translate(${pinch.zoom.x}px, ${pinch.zoom.y}px) scale(${pinch.zoom.scale})`
                }
              : undefined
          }
          onPointerDown={pinch.onPointerDown}
          onPointerMove={pinch.onPointerMove}
          onPointerUp={pinch.onPointerUp}
          onPointerCancel={pinch.onPointerUp}
          onClick={() => {
            // A drag ends in a click: it only moved the picture. A wheel zoom goes back to the fit.
            if (pinch.dragged()) {
              return
            }
            if (scaled) {
              pinch.fit()
              return
            }
            setZoomed((now) => !now)
          }}
        >
          <FallbackImage key={image.key} image={image} which="full" />
        </button>
      </div>
      {many ? (
        <>
          <button
            type="button"
            data-reading-lightbox-prev=""
            aria-label={t('fleet.reading.images.previous', 'Previous image')}
            onClick={() => go(-1)}
          >
            <ChevronLeft aria-hidden className="size-6" />
          </button>
          <button
            type="button"
            data-reading-lightbox-next=""
            aria-label={t('fleet.reading.images.next', 'Next image')}
            onClick={() => go(1)}
          >
            <ChevronRight aria-hidden className="size-6" />
          </button>
        </>
      ) : null}
      <div data-reading-lightbox-foot="">
        {image.caption ? <p data-reading-lightbox-caption="">{image.caption}</p> : null}
        {credit ? (
          <p data-reading-lightbox-credit="">
            {credit.author ? (
              <span data-reading-lightbox-author="">
                {/* "Version 1 by Nohat" already says who; "Antoine Claudet" gets "By". */}
                {/\bby\b/i.test(credit.author)
                  ? credit.author
                  : `${t('fleet.reading.images.by', 'By')} ${credit.author}`}
              </span>
            ) : null}
            {credit.license && credit.licenseUrl ? (
              <button
                type="button"
                data-reading-lightbox-license=""
                onClick={() => {
                  close()
                  onLink(credit.licenseUrl)
                }}
              >
                {credit.license}
              </button>
            ) : credit.license ? (
              <span data-reading-lightbox-license="">{credit.license}</span>
            ) : null}
          </p>
        ) : null}
        {many ? (
          <div data-reading-lightbox-strip="">
            {images.map((item, at) => (
              <button
                key={item.key}
                type="button"
                aria-label={item.caption || String(at + 1)}
                aria-current={at === index ? 'true' : undefined}
                onClick={() => {
                  setZoomed(false)
                  openReadingImage(pageId, item.key)
                }}
              >
                <img src={item.key} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  )
}
