import { create } from 'zustand'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import { useLinkRouting } from './link-routing-store'
import { arcImportRows } from './settings/rule-target'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 7): Arc's link routes are looked for once,
 * at the first start with this step. When Arc has routes Forca does not have yet, the Links page
 * offers them under "Needs you" until you import them or say Not now (Arc ends 22 Dec).
 */

export type ArcOfferStatus = 'unchecked' | 'offered' | 'done'

type ArcOfferState = {
  status: ArcOfferStatus
  /** How many of Arc's routes are new to Forca, when offered. */
  count: number
  offer: (count: number) => void
  /** Imported, or Not now: the offer goes for good. */
  finish: () => void
}

const STORAGE_KEY = 'forca.link-arc-offer.v1'

function load(): { status: ArcOfferStatus; count: number } {
  const saved = readLocalJson(STORAGE_KEY)
  if (typeof saved !== 'object' || saved === null) {
    return { status: 'unchecked', count: 0 }
  }
  const status = 'status' in saved ? saved.status : null
  const count = 'count' in saved && typeof saved.count === 'number' ? saved.count : 0
  return status === 'offered' || status === 'done'
    ? { status, count }
    : { status: 'unchecked', count: 0 }
}

export const useArcOffer = create<ArcOfferState>((set) => ({
  ...load(),
  offer: (count) => set({ status: 'offered', count }),
  finish: () => set({ status: 'done', count: 0 })
}))

useArcOffer.subscribe(({ status, count }) => writeLocalJson(STORAGE_KEY, { status, count }))

/** Looks for Arc's routes once; a failed read tries again at the next start. */
export async function checkArcOnce(): Promise<void> {
  const api = window.api.fleet?.linkRouting
  if (!api || useArcOffer.getState().status !== 'unchecked') {
    return
  }
  const read = await api.readArcRules().catch(() => null)
  if (!read || useArcOffer.getState().status !== 'unchecked') {
    return
  }
  const fresh = read.found
    ? arcImportRows(read.rules, [], useLinkRouting.getState().rules).filter((row) => !row.duplicate)
        .length
    : 0
  if (fresh > 0) {
    useArcOffer.getState().offer(fresh)
  } else {
    useArcOffer.getState().finish()
  }
}
