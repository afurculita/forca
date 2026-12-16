// Forca fork: "Read next" for a wiki article (fleet/plans/wikipedia.md, step 5). Like link peeks,
// the page asks its own wiki: a `morelike:` search for articles like this one. Each result then
// gets the same summary a link peek shows. Free: no model.
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { isRecord, line, webLink } from './reading-sanitize'
import { peekWikiArticle, type WikiPeek } from './reading-wiki-peek'

export type WikiNextItem = { title: string; href: string }
export type WikiNext = WikiNextItem & { peek: WikiPeek | null }

const SHOWN = 3
const TIMEOUT_MS = 8000
const cache = new Map<string, Promise<WikiNext[]>>()

/** The script the page runs to find related articles. Exported for tests. */
export function relatedScript(title: string): string {
  const name = JSON.stringify(title)
  return `(async function () {
  var title = ${name};
  try {
    var config = window.mw && window.mw.config;
    var path = config && config.get('wgScriptPath');
    var article = config && config.get('wgArticlePath');
    var base = typeof path === 'string' ? path : '/w';
    var pattern = typeof article === 'string' && article.indexOf('$1') >= 0 ? article : '/wiki/$1';
    var url = base + '/api.php?action=query&format=json&formatversion=2&list=search&srnamespace=0&srlimit=${SHOWN + 1}&srprop=&srsearch=' + encodeURIComponent('morelike:' + title);
    var data = await (await fetch(url, { headers: { accept: 'application/json' } })).json();
    var hits = (data && data.query && data.query.search) || [];
    return hits.map(function (hit) {
      var name = String((hit && hit.title) || '');
      return { title: name, href: new URL(pattern.replace('$1', encodeURIComponent(name.replace(/ /g, '_'))), location.href).href };
    });
  } catch (error) {
    return null;
  }
})()`
}

function sameTitle(a: string, b: string): boolean {
  return a.replace(/_/g, ' ').trim().toLowerCase() === b.replace(/_/g, ' ').trim().toLowerCase()
}

/** The page's reply as up to three articles on the page's own site, the article itself left out. */
export function toWikiNext(raw: unknown, title: string, pageUrl: string): WikiNextItem[] {
  let origin = ''
  try {
    origin = new URL(pageUrl).origin
  } catch {
    return []
  }
  const items: WikiNextItem[] = []
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (!isRecord(entry)) {
      continue
    }
    const name = line(entry.title, 200)
    const href = webLink(entry.href)
    if (!name || !href || sameTitle(name, title) || items.some((item) => item.href === href)) {
      continue
    }
    if (new URL(href).origin === origin) {
      items.push({ title: name, href })
    }
  }
  return items.slice(0, SHOWN)
}

async function readNext(pageId: string, title: string, pageUrl: string): Promise<WikiNext[]> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return []
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS)
  })
  let raw: unknown = null
  try {
    raw = await Promise.race([webview.executeJavaScript(relatedScript(title)), late])
  } catch {
    raw = null
  } finally {
    clearTimeout(timer)
  }
  const items = toWikiNext(raw, title, pageUrl)
  return Promise.all(
    items.map(async (item) => ({
      ...item,
      peek: await peekWikiArticle(pageId, item.href, item.title)
    }))
  )
}

/** Related articles for "Read next"; asked once per article while the app runs. */
export function wikiReadNext(pageId: string, title: string, pageUrl: string): Promise<WikiNext[]> {
  const key = `${pageUrl.split('#')[0]}|${title}`
  const known = cache.get(key)
  if (known) {
    return known
  }
  const next = readNext(pageId, title, pageUrl)
  cache.set(key, next)
  // Nothing found may be a slow or offline wiki: ask again next time.
  void next.then((items) => {
    if (items.length === 0) {
      cache.delete(key)
    }
  })
  return next
}
