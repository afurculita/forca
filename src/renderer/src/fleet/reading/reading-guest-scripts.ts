// Forca fork: the scripts reading mode runs in a web page (fleet/plans/reading-mode.md, steps 1 and
// "Threads built"). Mozilla Readability (Apache-2.0) goes in as source text. Each script is wrapped
// in a function whose `module` parameter is undefined, so Readability's `module.exports = ...` line
// never touches the page's own globals. Discussion pages are read by a site adapter first; when
// none matches, Readability reads the page as an article.
import readabilitySource from '@mozilla/readability/Readability.js?raw'
import readerableSource from '@mozilla/readability/Readability-readerable.js?raw'
import { extractReadingInGuest } from './reading-guest-extract'
import { makeReadingKit } from './reading-guest-kit'
import { readHackerNews, readLobsters, readReddit } from './reading-guest-threads'
import { readDiscourse, readGitHub, readStackExchange } from './reading-guest-threads-more'
import { readWikiExtras } from './reading-guest-wiki'
import { readXThread } from './reading-guest-x'
import { readXConversation } from './reading-guest-x-conversation'

/** Site adapters, tried in order. Each returns null when the page is not its kind of thread. */
export const THREAD_ADAPTERS = [
  readHackerNews,
  readReddit,
  readGitHub,
  readStackExchange,
  readDiscourse,
  readLobsters,
  readXThread,
  readXConversation
]

/** Cheap marks of a discussion page the adapters can read: the 📖 shows for these too. */
export const THREAD_PAGE_SELECTOR = [
  'table.fatitem',
  'shreddit-comment',
  'shreddit-post',
  '.commentarea .thing.comment',
  '.js-discussion .timeline-comment .comment-body',
  '[data-testid="issue-viewer-issue-container"]',
  '#question .js-post-body',
  '.topic-post .cooked',
  'div.comment[data-shortid]',
  // A long X thread, as the X page script marks it (fleet/plans/essential-sites.md, step 4).
  '[data-forca-x-thread]',
  // Any X status page while "Conversation as a thread" is on (FOR-458).
  '[data-forca-x-conversation]'
].join(', ')

/** A MediaWiki article (fleet/plans/wikipedia.md): even a short stub gets the 📖. */
export const WIKI_PAGE_SELECTOR = '#mw-content-text .mw-parser-output'

/** The thread on this page as reading data, or null. Runs the same code the page runs. */
export function extractThread(doc: Document, win: Window): unknown {
  const kit = makeReadingKit(doc, win)
  for (const adapter of THREAD_ADAPTERS) {
    try {
      const thread = kit.finish(adapter(doc, kit))
      if (thread) {
        return thread
      }
    } catch {
      // Markup the adapter did not expect: try the next one.
    }
  }
  return null
}

/** True when the page probably has an article or a thread to read. Cheap: it does not parse. */
export const READERABLE_SCRIPT = `(function (module) {
${readerableSource}
;try { return document.querySelector(${JSON.stringify(`${THREAD_PAGE_SELECTOR}, ${WIKI_PAGE_SELECTOR}`)}) !== null || isProbablyReaderable(document) === true } catch (error) { return false }
})(undefined)`

const ADAPTERS_SOURCE = `[${THREAD_ADAPTERS.map((adapter) => adapter.toString()).join(',\n')}]`

/** The page as plain data (a thread, else see `extractReadingInGuest`), or null. */
export const EXTRACT_SCRIPT = `(function (module) {
${readabilitySource}
;var kit = (${makeReadingKit.toString()})(document, window)
;var adapters = ${ADAPTERS_SOURCE}
;for (var i = 0; i < adapters.length; i++) { try { var thread = kit.finish(adapters[i](document, kit)); if (thread) { return thread } } catch (error) {} }
;try { return (${extractReadingInGuest.toString()})(Readability, document, window, kit, ${readWikiExtras.toString()}) } catch (error) { return null }
})(undefined)`

/** Scrolls the page to `y` px from its top. */
export function scrollPageScript(y: number): string {
  return `window.scrollTo(0, ${Math.max(0, Math.round(y))})`
}
