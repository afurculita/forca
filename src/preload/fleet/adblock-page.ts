// Forca fork: a session preload in every frame of browser pages (fleet/plans/adblock.md). It also
// puts site themes in at document start (site-theme-page.ts, fleet/plans/site-themes.md). At
// document start it asks main, with one async request, for this page's hiding rules and page
// scripts, and applies them as soon as the reply comes, normally before the page's own scripts
// (YouTube needs that). Then it hides ad elements by class and id as the page adds them.
import type { IpcRenderer, WebFrame } from 'electron'
import {
  FLEET_ADBLOCK_CHANNELS,
  type AdblockCosmetics
} from '../../shared/fleet/adblock/adblock-types'
import { parseAdblockProceduralRules } from '../../shared/fleet/adblock/adblock-procedural'
import { createAdblockProceduralRunner } from './adblock-procedural-run'
import { startSiteThemePage } from './site-theme-page'
import { startDrmWatch } from './drm-watch-page'

const {
  ipcRenderer,
  webFrame
}: { ipcRenderer: IpcRenderer; webFrame: WebFrame } = require('electron')

/** Classes and ids already asked about; capped so a page that makes endless ones costs nothing. */
const SEEN_MAX = 20_000
const FLUSH_MS = 60
/** Procedural rules run again at most this often while the page changes. */
const PROCEDURAL_MS = 100

function addCss(css: string): void {
  if (css) {
    // User-origin rules win over the page's own styles.
    webFrame.insertCSS(css, { cssOrigin: 'user' })
  }
}

function watchClassesAndIds(exceptions: string[]): void {
  const seen = new Set<string>()
  let classes: string[] = []
  let ids: string[] = []
  let timer: ReturnType<typeof setTimeout> | null = null

  const flush = (): void => {
    timer = null
    if (classes.length === 0 && ids.length === 0) {
      return
    }
    const asked = { classes, ids }
    classes = []
    ids = []
    void ipcRenderer
      .invoke(FLEET_ADBLOCK_CHANNELS.classIdSelectors, asked.classes, asked.ids, exceptions)
      .then((css: unknown) => addCss(typeof css === 'string' ? css : ''))
      .catch(() => {})
  }
  const note = (kind: 'c' | 'i', name: string): void => {
    const key = `${kind}${name}`
    if (!name || seen.has(key) || seen.size >= SEEN_MAX) {
      return
    }
    seen.add(key)
    ;(kind === 'c' ? classes : ids).push(name)
    timer ??= setTimeout(flush, FLUSH_MS)
  }
  const collect = (element: Element): void => {
    element.classList.forEach((name) => note('c', name))
    if (element.id) {
      note('i', element.id)
    }
  }
  const scan = (root: Element | Document): void => {
    if (root instanceof Element) {
      collect(root)
    }
    root.querySelectorAll('[class],[id]').forEach(collect)
  }

  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target instanceof Element) {
          collect(record.target)
        }
        continue
      }
      record.addedNodes.forEach((node) => {
        if (node instanceof Element) {
          scan(node)
        }
      })
    }
  }).observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'id']
  })
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => scan(document), { once: true })
  } else {
    scan(document)
  }
}

/** Runs uBlock's procedural rules once the page is read, then again as it changes. */
function runProcedural(texts: string[]): void {
  const rules = parseAdblockProceduralRules(texts)
  if (rules.length === 0) {
    return
  }
  const run = createAdblockProceduralRunner(rules, document, addCss)
  let timer: ReturnType<typeof setTimeout> | null = null
  const later = (): void => {
    timer ??= setTimeout(() => {
      timer = null
      run()
    }, PROCEDURAL_MS)
  }
  const begin = (): void => {
    run()
    new MutationObserver(later).observe(document, { childList: true, subtree: true })
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', begin, { once: true })
  } else {
    begin()
  }
}

function apply(rules: AdblockCosmetics): void {
  if (rules.script) {
    // Runs in the page's own world, not subject to its script policy.
    void webFrame.executeJavaScript(rules.script).catch(() => {})
  }
  addCss(rules.css)
  if (rules.generic) {
    watchClassesAndIds(rules.exceptions)
  }
  if (rules.procedural?.length) {
    runProcedural(rules.procedural)
  }
}

function start(): void {
  if (location.protocol !== 'http:' && location.protocol !== 'https:') {
    return
  }
  // Asked at document start; the rules apply as soon as main replies.
  void ipcRenderer
    .invoke(FLEET_ADBLOCK_CHANNELS.cosmetics, location.href)
    .then((rules: AdblockCosmetics | null) => {
      if (rules) {
        apply(rules)
      }
    })
    .catch(() => {})
}

start()
startSiteThemePage(ipcRenderer, webFrame)
startDrmWatch(ipcRenderer, webFrame)
