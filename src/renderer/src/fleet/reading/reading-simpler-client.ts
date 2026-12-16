// Forca fork: asks for "Simpler" and keeps the answers (fleet/plans/wikipedia.md, step 3). Only on
// the reader's click. Answers are kept by the page address and a hash of the section's text, in
// memory and in localStorage (last 100), so reopening the page shows them without a new call.
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { ReadingSimplerReply } from '../../../../shared/fleet/reading/reading-simpler'
import type { ReadingArticle } from './reading-article'
import { hashText } from './reading-plan-cache'
import type { WikiSection } from './reading-wiki-sections'

const STORAGE_KEY = 'forca.reading.simpler'
const MAX_KEPT = 100
const TIMEOUT_MS = 90_000

export type SimplerState = 'loading' | 'failed' | { paragraphs: string[] }

type SimplerStore = {
  /** `${pageId}|${sectionId}` -> what the box shows; absent when the box is closed. */
  shown: Record<string, SimplerState>
  set: (key: string, state: SimplerState | null) => void
}

export const useSimpler = create<SimplerStore>((set) => ({
  shown: {},
  set: (key, state) =>
    set((now) => {
      const shown = { ...now.shown }
      if (state === null) {
        delete shown[key]
      } else {
        shown[key] = state
      }
      return { shown }
    })
}))

export const simplerKey = (pageId: string, sectionId: string): string => `${pageId}|${sectionId}`

let kept: Map<string, string[]> | null = null

function store(): Map<string, string[]> {
  if (kept) {
    return kept
  }
  kept = new Map()
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    for (const pair of Array.isArray(raw) ? raw : []) {
      if (
        Array.isArray(pair) &&
        typeof pair[0] === 'string' &&
        Array.isArray(pair[1]) &&
        pair[1].every((item: unknown) => typeof item === 'string')
      ) {
        kept.set(pair[0], pair[1])
      }
    }
  } catch {
    // A broken store starts empty.
  }
  return kept
}

function keep(key: string, paragraphs: string[]): void {
  const map = store()
  map.delete(key)
  map.set(key, paragraphs)
  while (map.size > MAX_KEPT) {
    const oldest = map.keys().next().value
    if (oldest === undefined) {
      break
    }
    map.delete(oldest)
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...map.entries()]))
  } catch {
    // Storage full or off: kept in memory until the app quits.
  }
}

/** Shows the section in plain words: from the store, else asks the model. */
export async function askSimpler(
  pageId: string,
  article: Pick<ReadingArticle, 'url' | 'title' | 'lang'>,
  section: WikiSection
): Promise<void> {
  const key = simplerKey(pageId, section.id)
  const { set } = useSimpler.getState()
  const storeKey = `${article.url}#${hashText(section.text)}`
  const known = store().get(storeKey)
  if (known) {
    set(key, { paragraphs: known })
    return
  }
  set(key, 'loading')
  const reply = await callRuntimeRpc<ReadingSimplerReply>(
    { kind: 'local' },
    'fleetReading.simpler',
    {
      pageId,
      sectionId: section.id,
      title: article.title.slice(0, 300),
      heading: section.heading.slice(0, 300),
      text: section.text,
      lang: article.lang.slice(0, 20)
    },
    { timeoutMs: TIMEOUT_MS }
  ).catch(() => null)
  // Closed while it ran: stay closed.
  if (useSimpler.getState().shown[key] !== 'loading') {
    return
  }
  const paragraphs = reply?.paragraphs ?? null
  if (paragraphs) {
    keep(storeKey, paragraphs)
    set(key, { paragraphs })
  } else {
    set(key, 'failed')
  }
}

export function closeSimpler(pageId: string, sectionId: string): void {
  useSimpler.getState().set(simplerKey(pageId, sectionId), null)
}
