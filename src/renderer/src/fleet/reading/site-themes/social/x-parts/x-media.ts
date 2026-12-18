// Forca fork: calmer pictures and video on X (fleet/plans/essential-sites.md, "X reading tools",
// FOR-455), the 'media' tool. Videos never start by themselves: one that starts without a recent
// press (pointer or key) on it is paused, and once a person starts a video it is theirs. GIFs (X's
// looping muted videos, served from /tweet_video/) play while the pointer is over them. In X's own
// photo viewer the picture is swapped for its original size (name=orig); X's arrow keys still move
// through the post's pictures. Both web apps: the older one's data-testid players and its
// background-image photos, and xweb's plain video and img. GIF detection and the viewer's address
// follow Control Panel for Twitter (insin/control-panel-for-twitter, v5, read 2026-12-18).
// Goes to the page as source text: self-contained, no imports used at runtime, no outside names.
import type { SocialKit } from '../social-types'

export function xMedia(doc: Document, kit: SocialKit): void {
  if (!kit.options.tools.media) {
    return
  }
  const isGif = (video: HTMLVideoElement): boolean => {
    const sources = [...video.querySelectorAll('source')].map((source) => source.src)
    return /\/tweet_video(?:_thumb)?\//.test(
      [video.getAttribute('poster'), video.currentSrc, video.getAttribute('src'), ...sources].join(
        ' '
      )
    )
  }
  // The part of the page that belongs to one video: its player (older app), or up to three
  // levels around it that stop short of the post's text (xweb), so its own buttons count.
  const boxOf = (video: HTMLVideoElement): Element => {
    const player = video.closest('[data-testid="videoPlayer"], [data-testid="videoComponent"]')
    if (player) {
      return player
    }
    let box: Element = video
    for (let level = 0; level < 3; level++) {
      const up = box.parentElement
      if (
        !up ||
        up.matches('article, [role="dialog"]') ||
        up.querySelector('[data-testid="tweetText"], [dir="auto"][class~="whitespace-pre-wrap"]')
      ) {
        break
      }
      box = up
    }
    return box
  }

  kit.once('x-media-video', () => {
    // Videos a person started: they stay theirs (X may pause and play them again on scroll).
    const theirs = new WeakSet<HTMLVideoElement>()
    let pressed: { at: number; target: Node } | null = null
    let hovered: HTMLVideoElement | null = null
    const press = (event: Event): void => {
      const target =
        event.type === 'keydown'
          ? doc.activeElement
          : event.target instanceof Node
            ? event.target
            : null
      if (target) {
        pressed = { at: Date.now(), target }
      }
    }
    const pressedOn = (video: HTMLVideoElement): boolean =>
      pressed !== null && Date.now() - pressed.at < 5000 && boxOf(video).contains(pressed.target)
    const stop = (video: HTMLVideoElement): void => {
      if (!video.paused) {
        video.pause()
      }
    }
    kit.listen(doc, 'pointerdown', press)
    kit.listen(doc, 'keydown', press)
    // `play` does not bubble, but a capture listener on the document still hears it.
    kit.listen(doc, 'play', (event) => {
      const video = event.target
      if (!(video instanceof HTMLVideoElement) || theirs.has(video) || video === hovered) {
        return
      }
      if (pressedOn(video)) {
        theirs.add(video)
        return
      }
      stop(video)
    })
    // GIFs play while the pointer is over them and pause when it leaves.
    kit.listen(doc, 'pointerover', (event) => {
      const target = event.target
      if (!(target instanceof Node)) {
        return
      }
      for (const video of doc.querySelectorAll('video')) {
        if (video !== hovered && isGif(video) && boxOf(video).contains(target)) {
          hovered = video
          video.muted = true
          try {
            void Promise.resolve(video.play()).catch(() => undefined)
          } catch {
            // A video that cannot play yet stays as it is.
          }
          return
        }
      }
    })
    kit.listen(doc, 'pointerout', (event) => {
      const video = hovered
      const next = event instanceof MouseEvent ? event.relatedTarget : null
      if (!video || (next instanceof Node && boxOf(video).contains(next))) {
        return
      }
      hovered = null
      if (!theirs.has(video)) {
        stop(video)
      }
    })
    // Anything already playing when the tool starts did not start from a press.
    for (const video of doc.querySelectorAll('video')) {
      stop(video)
    }
  })

  // Full-size pictures in X's photo viewer (its address ends in /photo/<n>; xweb's immersive
  // viewer in /mediaviewer).
  kit.once('x-media-undo', () =>
    kit.onUndo(() => {
      for (const img of doc.querySelectorAll<HTMLImageElement>('img[data-forca-x-src]')) {
        img.src = img.getAttribute('data-forca-x-src') ?? img.src
      }
      for (const img of doc.querySelectorAll<HTMLImageElement>('img[data-forca-x-srcset]')) {
        img.srcset = img.getAttribute('data-forca-x-srcset') ?? ''
      }
      for (const el of doc.querySelectorAll<HTMLElement>('[data-forca-x-bg]')) {
        el.style.backgroundImage = el.getAttribute('data-forca-x-bg') ?? ''
      }
    })
  )
  const path = doc.defaultView?.location.pathname ?? ''
  if (!/\/status\/\d+\/(?:photo\/\d+|mediaviewer)\/?$/.test(path)) {
    return
  }
  const original = (src: string): string | null => {
    let url: URL
    try {
      url = new URL(src)
    } catch {
      return null
    }
    if (url.hostname !== 'pbs.twimg.com' || !url.pathname.startsWith('/media/')) {
      return null
    }
    // The older address form puts the size after a colon: /media/ID.jpg:large.
    url.pathname = url.pathname.replace(/:[a-z0-9]+$/i, '')
    url.searchParams.set('name', 'orig')
    return url.href
  }
  for (const img of doc.querySelectorAll<HTMLImageElement>(
    ':is([role="dialog"], [aria-modal="true"]) img[src*="pbs.twimg.com/media/"]'
  )) {
    const full = original(img.src)
    if (!full || img.src === full) {
      continue
    }
    kit.mark(img, 'data-forca-x-src', img.src)
    if (img.hasAttribute('srcset')) {
      kit.mark(img, 'data-forca-x-srcset', img.srcset)
      img.removeAttribute('srcset')
    }
    img.src = full
    // The older app shows the picture as the background of the box next to the img.
    const box = img.previousElementSibling
    const bg = box instanceof HTMLElement ? box.style.backgroundImage : ''
    if (box instanceof HTMLElement && bg.includes('pbs.twimg.com/media/') && !bg.includes(full)) {
      kit.mark(box, 'data-forca-x-bg', bg)
      box.style.backgroundImage = `url("${full}")`
    }
  }
}
