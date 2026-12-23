// Forca fork: Wikipedia articles you read, kept for offline (fleet/plans/essential-sites.md, step 8,
// FOR-402). Each article opened in reading view is kept on this computer (the last 200) as the
// page's own reply, so a kept copy is checked the same way a live page is. When a Wikipedia page
// fails to load (no network) and a copy is kept, reading view opens it, marked "Saved copy · date".
// Link peeks are kept too, so the copy's peeks work offline.
import { useEffect } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { keptGet, keptPut } from '../kept/kept-db'
import type { WikiPeek } from './reading-wiki-peek'

const MAX_ARTICLES = 200
const MAX_PEEKS = 2000

/** The key of a Wikipedia article address (no hash); null for any other address. */
export function wikiCopyKey(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || !/(^|\.)wikipedia\.org$/.test(parsed.hostname)) {
      return null
    }
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return null
  }
}

function isObject(value: unknown): value is object {
  return value !== null && typeof value === 'object'
}

export function keepWikiCopy(raw: unknown, url: string): void {
  const key = wikiCopyKey(url)
  if (key && isObject(raw)) {
    void keptPut('articles', key, raw, MAX_ARTICLES)
  }
}

/** The page's reply kept for this address, and when it was kept. */
export async function keptWikiCopy(url: string): Promise<{ raw: object; at: number } | null> {
  const key = wikiCopyKey(url)
  const kept = key ? await keptGet('articles', key, isObject) : null
  return kept ? { raw: kept.value, at: kept.at } : null
}

function isPeek(value: unknown): value is WikiPeek {
  return (
    isObject(value) &&
    'title' in value &&
    'description' in value &&
    'extract' in value &&
    'image' in value &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    typeof value.extract === 'string' &&
    typeof value.image === 'string'
  )
}

export async function keptPeek(key: string): Promise<WikiPeek | null> {
  return (await keptGet('peeks', key, isPeek))?.value ?? null
}

export function keepPeek(key: string, peek: WikiPeek): void {
  void keptPut('peeks', key, peek, MAX_PEEKS)
}

/** The address of a page that failed to load, or '' while it is fine. */
function failedAddress(
  pages: readonly { id: string; url: string; loadError: { validatedUrl: string } | null }[],
  pageId: string
): string {
  const page = pages.find((candidate) => candidate.id === pageId)
  return page?.loadError ? page.loadError.validatedUrl || page.url : ''
}

/** A Wikipedia page that failed to load opens its kept copy in reading view. */
export function useKeptWikiCopy(
  pageId: string,
  workspaceId: string,
  open: (pageId: string) => Promise<boolean>
): void {
  const failed = useAppStoreFields(['browserPagesByWorkspace'], (state) =>
    failedAddress(state.browserPagesByWorkspace[workspaceId] ?? [], pageId)
  )
  useEffect(() => {
    if (!failed || !wikiCopyKey(failed)) {
      return
    }
    let stale = false
    void keptWikiCopy(failed).then((copy) => {
      if (copy && !stale) {
        void open(pageId)
      }
    })
    return () => {
      stale = true
    }
  }, [failed, pageId, open])
}

/** The address a failed page was loading, for `openReading` to look up a kept copy. */
export function failedAddressOf(
  pagesByWorkspace: Record<
    string,
    readonly { id: string; url: string; loadError: { validatedUrl: string } | null }[]
  >,
  pageId: string
): string {
  for (const pages of ownWorkspaceValues(pagesByWorkspace)) {
    const found = failedAddress(pages, pageId)
    if (found || pages.some((page) => page.id === pageId)) {
      return found
    }
  }
  return ''
}
