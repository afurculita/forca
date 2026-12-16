// Forca fork: shaped pages are kept, so reopening one is instant and makes no model call
// (fleet/plans/reading-mode.md, step 2). Keyed by the address and a hash of the extracted text; in
// memory, plus localStorage for the last 200 pages.
import type { ReadingPlan } from '../../../../shared/fleet/reading/reading-plan'
import { checkReadingPlan } from '../../../../shared/fleet/reading/reading-plan-check'
import type { ReadingArticle, ReadingBlock } from './reading-article'

export const READING_PLAN_CACHE_SIZE = 200
const STORAGE_KEY = 'forca.reading.plans'

/** Two 32-bit string hashes (FNV-1a and djb2) side by side: a cheap 64-bit fingerprint. */
export function hashText(text: string): string {
  let fnv = 0x811c9dc5
  let djb = 5381
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)
    fnv = Math.imul(fnv ^ code, 0x01000193) >>> 0
    djb = (Math.imul(djb, 33) + code) >>> 0
  }
  return `${fnv.toString(16).padStart(8, '0')}${djb.toString(16).padStart(8, '0')}`
}

/** All the text a block shows, on one string. */
export function blockText(block: ReadingBlock): string {
  return [block.text, ...(block.items ?? []), ...(block.rows ?? []).flat()].join('\n')
}

export function readingPlanKey(
  article: Pick<ReadingArticle, 'url' | 'title' | 'blocks' | 'wiki'>
): string {
  const text = [article.title, ...article.blocks.map(blockText)].join('\n\u0000')
  // A wiki article's plan has its own parts (wikipedia.md, step 2): plans kept before them differ.
  return `${article.url}#${hashText(text)}${article.wiki ? '#wiki' : ''}`
}

/** Oldest first; the newest page is last. Values are checked again when read. */
let entries: Map<string, unknown> | null = null

function readStored(): Map<string, unknown> {
  const map = new Map<string, unknown>()
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    const list: unknown[] = Array.isArray(raw) ? raw : []
    for (const item of list) {
      const pair: unknown[] = Array.isArray(item) ? item : []
      const [key, plan] = pair
      if (typeof key === 'string' && plan) {
        map.set(key, plan)
      }
    }
  } catch {
    // A broken store is an empty one.
  }
  return map
}

function cache(): Map<string, unknown> {
  entries ??= readStored()
  return entries
}

function persist(map: Map<string, unknown>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...map.entries()]))
  } catch {
    // Storage full or off: the plans stay in memory until the app quits.
  }
}

/** The kept plan for this page, checked again against its blocks; null when there is none. */
export function cachedReadingPlan(key: string, article: ReadingArticle): ReadingPlan | null {
  const map = cache()
  const stored = map.get(key)
  const plan = stored
    ? checkReadingPlan(
        stored,
        article.blocks.map((block) => ({ id: block.id, kind: block.kind }))
      )
    : null
  if (plan) {
    // Read last is kept longest.
    map.delete(key)
    map.set(key, stored)
    persist(map)
  }
  return plan
}

export function keepReadingPlan(key: string, plan: ReadingPlan): void {
  const map = cache()
  map.delete(key)
  map.set(key, plan)
  while (map.size > READING_PLAN_CACHE_SIZE) {
    const oldest = map.keys().next().value
    if (oldest === undefined) {
      break
    }
    map.delete(oldest)
  }
  persist(map)
}

/** Tests only: forget the memory copy so the next read comes from storage. */
export function resetReadingPlanMemory(): void {
  entries = null
}
