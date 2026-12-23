// Forca fork: link peeks for wiki articles in the reading view (fleet/plans/wikipedia.md, step 1).
// The page asks its own wiki for the linked article's first lines, so the request goes where the
// page already talks to, with the page's own cookies and container. Wikipedia answers the REST
// summary API; other MediaWiki sites answer the Action API. Replies are checked and cached.
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { keepPeek, keptPeek } from './wiki-kept'
import { isRecord, line, str, webLink } from './reading-sanitize'

export type WikiPeek = { title: string; description: string; extract: string; image: string }

const MAX_CACHED = 200
const TIMEOUT_MS = 6000
const cache = new Map<string, Promise<WikiPeek | null>>()

/** The script the page runs to read one article's summary. Exported for tests. */
export function peekScript(title: string): string {
  const name = JSON.stringify(title.replace(/ /g, '_'))
  return `(async function () {
  var title = ${name};
  try {
    var reply = await fetch('/api/rest_v1/page/summary/' + encodeURIComponent(title), { headers: { accept: 'application/json' } });
    if (reply.ok) {
      var page = await reply.json();
      if (page && page.extract) {
        return { title: page.title || '', description: page.description || '', extract: page.extract || '', image: (page.thumbnail && page.thumbnail.source) || '' };
      }
    }
  } catch (error) {}
  try {
    var path = window.mw && window.mw.config && window.mw.config.get('wgScriptPath');
    var base = typeof path === 'string' ? path : '/w';
    var url = base + '/api.php?action=query&format=json&redirects=1&prop=extracts%7Cpageimages&exintro=1&explaintext=1&exsentences=3&pithumbsize=320&titles=' + encodeURIComponent(title);
    var data = await (await fetch(url)).json();
    var pages = data && data.query && data.query.pages;
    var first = pages ? pages[Object.keys(pages)[0]] : null;
    if (first && !('missing' in first)) {
      return { title: first.title || '', description: '', extract: first.extract || '', image: (first.thumbnail && first.thumbnail.source) || '' };
    }
  } catch (error) {}
  return null;
})()`
}

/** The page's reply as a peek, or null when it says nothing to show. */
export function toWikiPeek(raw: unknown): WikiPeek | null {
  if (!isRecord(raw)) {
    return null
  }
  const extract = str(raw.extract, 1200).replace(/\s+/g, ' ').trim()
  const title = line(raw.title, 200)
  if (!title || !extract) {
    return null
  }
  const image = webLink(raw.image) ?? ''
  return {
    title,
    description: line(raw.description, 200),
    extract,
    image: image.startsWith('https:') ? image : ''
  }
}

async function readPeek(pageId: string, title: string): Promise<WikiPeek | null> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return null
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS)
  })
  try {
    const raw: unknown = await Promise.race([webview.executeJavaScript(peekScript(title)), late])
    return toWikiPeek(raw)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** The linked article's summary; one request per article and page origin. */
export function peekWikiArticle(
  pageId: string,
  href: string,
  title: string
): Promise<WikiPeek | null> {
  let origin = ''
  try {
    origin = new URL(href).origin
  } catch {
    return Promise.resolve(null)
  }
  // One entry whether the title came with spaces or underscores.
  const key = `${origin}|${title.replace(/_/g, ' ')}`
  const known = cache.get(key)
  if (known) {
    return known
  }
  // The kept peek first (it works offline), then the wiki; a fresh one is kept (step 8, FOR-402).
  const next = keptPeek(key).then(
    (kept) =>
      kept ??
      readPeek(pageId, title).then((peek) => {
        if (peek) {
          keepPeek(key, peek)
        }
        return peek
      })
  )
  cache.set(key, next)
  // A failed read may work later (offline, slow wiki): forget it.
  void next.then((peek) => {
    if (!peek) {
      cache.delete(key)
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
