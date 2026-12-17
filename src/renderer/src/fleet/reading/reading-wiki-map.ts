// Forca fork: a map beside a place article's cover, after Wikiwand (fleet/plans/wikipedia.md,
// "Images"). The map image comes from Wikimedia's map server (maps.wikimedia.org), which only
// draws for Wikimedia sites: it checks the request comes from one. So the page fetches the image
// itself, from where it already talks to, and hands it back as a data: address. Every field from
// the page is checked here.
import { useEffect, useState } from 'react'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { isRecord, line, webLink } from './reading-sanitize'

/** The article's place: where it is, how close the map looks, and the server that draws it. */
export type WikiPlace = { lat: number; lon: number; zoom: number; mapServer: string }

const MAX_MAP_CHARS = 4_000_000
const TIMEOUT_MS = 8000
const MAX_CACHED = 40
const cache = new Map<string, Promise<string | null>>()

/** How close the map looks for a kind of place, from the coordinates link ("type:city(9000000)"). */
const ZOOM_BY_TYPE: Record<string, number> = {
  country: 5,
  state: 6,
  adm1st: 6,
  adm2nd: 8,
  adm3rd: 10,
  waterbody: 8,
  river: 9,
  isle: 10,
  forest: 10,
  mountain: 11,
  glacier: 11,
  pass: 12,
  airport: 12,
  event: 13,
  railwaystation: 15,
  edu: 15,
  landmark: 15
}

/** The map's zoom from the coordinates link's params: its "dim:" (size), else its "type:". */
export function zoomFor(params: string): number {
  const dim = /(?:^|_)dim:(\d+(?:\.\d+)?)(km)?/i.exec(params)
  if (dim) {
    const meters = Number(dim[1]) * (dim[2] ? 1000 : 1)
    if (meters > 0) {
      // About three times the place's size across a 400-pixel map.
      return Math.max(2, Math.min(16, Math.round(Math.log2(20_872_400 / meters))))
    }
  }
  const type = /(?:^|_)type:([a-z0-9]+)(?:\((\d[\d,]*)\))?/i.exec(params)
  if (!type) {
    return 12
  }
  const kind = type[1].toLowerCase()
  if (kind === 'city') {
    const people = Number((type[2] ?? '').replace(/,/g, ''))
    return people >= 1_000_000 ? 9 : people >= 100_000 ? 11 : 12
  }
  return ZOOM_BY_TYPE[kind] ?? 12
}

/** The page's place, or null when it has none, is not on Earth, or has no map server. */
export function toPlace(raw: unknown): WikiPlace | null {
  if (!isRecord(raw)) {
    return null
  }
  const lat = typeof raw.lat === 'number' ? raw.lat : Number.NaN
  const lon = typeof raw.lon === 'number' ? raw.lon : Number.NaN
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) {
    return null
  }
  const params = line(raw.params, 300)
  // Places on the Moon or Mars have coordinates too.
  if (/(?:^|_)globe:(?!earth)/i.test(params)) {
    return null
  }
  const server = webLink(raw.mapServer)
  if (!server) {
    return null
  }
  return { lat, lon, zoom: zoomFor(params), mapServer: new URL(server).origin }
}

/** The map image's address: `width` by `height` at twice the pixels, for sharp screens. */
export function mapImageUrl(place: WikiPlace, width: number, height: number): string {
  const at = `${place.zoom},${place.lat.toFixed(5)},${place.lon.toFixed(5)}`
  return `${place.mapServer}/img/osm-intl,${at},${width}x${height}@2x.png`
}

/** The place on OpenStreetMap, where the map's data comes from, for a click on the map. */
export function placeLink(place: WikiPlace): string {
  const lat = place.lat.toFixed(5)
  const lon = place.lon.toFixed(5)
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=${place.zoom}/${lat}/${lon}`
}

/** The script the page runs to fetch the map image as a data: address. Exported for tests. */
export function mapScript(url: string): string {
  return `(async function () {
  try {
    var reply = await fetch(${JSON.stringify(url)}, { credentials: 'omit' });
    var type = reply.headers.get('content-type') || '';
    if (!reply.ok || !/^image\\/(png|jpeg|webp)/.test(type)) {
      return null;
    }
    var blob = await reply.blob();
    if (blob.size > 2500000) {
      return null;
    }
    return await new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { resolve(null); };
      reader.readAsDataURL(blob);
    });
  } catch (error) {}
  return null;
})()`
}

/** The page's reply as an image address, or null when it is not a picture. */
export function toMapImage(raw: unknown): string | null {
  return typeof raw === 'string' &&
    raw.length < MAX_MAP_CHARS &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(raw)
    ? raw
    : null
}

async function readMap(pageId: string, url: string): Promise<string | null> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return null
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS)
  })
  try {
    const raw: unknown = await Promise.race([webview.executeJavaScript(mapScript(url)), late])
    return toMapImage(raw)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function mapImage(pageId: string, url: string): Promise<string | null> {
  const known = cache.get(url)
  if (known) {
    return known
  }
  const next = readMap(pageId, url)
  cache.set(url, next)
  // A failed fetch may work later (offline, slow server): forget it.
  void next.then((image) => {
    if (!image) {
      cache.delete(url)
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

/** The map image for the cover, or null until it has loaded (and for good when it cannot). */
export function useWikiMap(
  pageId: string,
  place: WikiPlace | null,
  width: number,
  height: number
): string | null {
  const url = place ? mapImageUrl(place, width, height) : ''
  const [found, setFound] = useState<{ url: string; image: string | null }>({
    url: '',
    image: null
  })
  useEffect(() => {
    if (!url) {
      return
    }
    let live = true
    void mapImage(pageId, url).then((image) => {
      if (live) {
        setFound({ url, image })
      }
    })
    return () => {
      live = false
    }
  }, [pageId, url])
  return found.url === url ? found.image : null
}
