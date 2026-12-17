// Forca fork: who made a wiki picture and under which license, for the image viewer
// (fleet/plans/wikipedia.md, "Images"). Like Wikipedia's Media Viewer, the page asks its own wiki's
// Action API (imageinfo, extmetadata) for the file the picture links to, so the request goes where
// the page already talks to. The reply is plain text by the time it leaves the page, and is
// checked and cached here.
import { useEffect, useState } from 'react'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { isRecord, line, webLink } from './reading-sanitize'

export type ImageCredit = { author: string; license: string; licenseUrl: string }

const MAX_CACHED = 200
const TIMEOUT_MS = 6000
const cache = new Map<string, Promise<ImageCredit | null>>()

/** The file's title ("File:Ada.jpg") when the link is a wiki file page, else ''. */
export function fileTitle(link: string): string {
  try {
    const url = new URL(link)
    const path = /\/wiki\/([^/]+)$/.exec(url.pathname)?.[1]
    const name = decodeURIComponent(path ?? url.searchParams.get('title') ?? '').replace(/_/g, ' ')
    // A namespace, then a name: "File:…", or the wiki's own word for it ("Fișier:…").
    return /^[^:]{1,40}:.+\.[a-z0-9]{2,5}$/i.test(name) ? name : ''
  } catch {
    return ''
  }
}

/** The script the page runs to read one file's author and license. Exported for tests. */
export function creditScript(link: string, title: string): string {
  return `(async function () {
  var link = ${JSON.stringify(link)};
  var title = ${JSON.stringify(title)};
  try {
    if (new URL(link, location.href).origin !== location.origin) {
      return null;
    }
    var path = window.mw && window.mw.config && window.mw.config.get('wgScriptPath');
    var base = typeof path === 'string' ? path : '/w';
    var url = base + '/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=Artist%7CLicenseShortName%7CLicenseUrl&titles=' + encodeURIComponent(title);
    var data = await (await fetch(url)).json();
    var page = data && data.query && data.query.pages && data.query.pages[0];
    var info = page && page.imageinfo && page.imageinfo[0];
    var meta = info && info.extmetadata;
    if (!meta) {
      return null;
    }
    var text = function (key) {
      var value = meta[key] && meta[key].value;
      if (typeof value !== 'string') {
        return '';
      }
      return new DOMParser().parseFromString(value, 'text/html').body.textContent || '';
    };
    return { author: text('Artist'), license: text('LicenseShortName'), licenseUrl: text('LicenseUrl') };
  } catch (error) {}
  return null;
})()`
}

/** The page's reply as a credit, or null when it names neither an author nor a license. */
export function toImageCredit(raw: unknown): ImageCredit | null {
  if (!isRecord(raw)) {
    return null
  }
  const author = line(raw.author, 160)
  const license = line(raw.license, 60)
  if (!author && !license) {
    return null
  }
  const given = line(raw.licenseUrl, 400)
  const url = webLink(given.startsWith('//') ? `https:${given}` : given) ?? ''
  return { author, license, licenseUrl: license && url.startsWith('https:') ? url : '' }
}

async function readCredit(
  pageId: string,
  link: string,
  title: string
): Promise<ImageCredit | null> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return null
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS)
  })
  try {
    const raw: unknown = await Promise.race([
      webview.executeJavaScript(creditScript(link, title)),
      late
    ])
    return toImageCredit(raw)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** The picture's credit; one request per file page. */
export function imageCredit(pageId: string, link: string): Promise<ImageCredit | null> {
  const title = fileTitle(link)
  if (!title) {
    return Promise.resolve(null)
  }
  const known = cache.get(link)
  if (known) {
    return known
  }
  const next = readCredit(pageId, link, title)
  cache.set(link, next)
  // A failed read may work later (offline, slow wiki): forget it.
  void next.then((credit) => {
    if (!credit) {
      cache.delete(link)
    }
  })
  if (cache.size > MAX_CACHED) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) {
      cache.delete(oldest)
    }
  }
  return next
}

/** The credit of the picture on screen; null until it is known, and for pictures without one. */
export function useImageCredit(pageId: string, link: string): ImageCredit | null {
  const [found, setFound] = useState<{ link: string; credit: ImageCredit | null }>({
    link: '',
    credit: null
  })
  useEffect(() => {
    if (!link) {
      return
    }
    let live = true
    void imageCredit(pageId, link).then((credit) => {
      if (live) {
        setFound({ link, credit })
      }
    })
    return () => {
      live = false
    }
  }, [pageId, link])
  return found.link === link ? found.credit : null
}
