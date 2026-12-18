// Forca fork: the receipts Tasks leaves when it tidies itself, and the plans the person reopened
// after an automatic close, so they stay open (fleet/plans/task-keys-features.md, phase 5).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeFileAtomic } from '../atomic-write'
import { fleetTrackersDir } from '../tracker-config-store'
import type { TidyReceipt } from '../../../../shared/fleet/trackers/tidy-types'

const KEEP_RECEIPTS = 50

export type TidyState = { receipts: TidyReceipt[]; keepOpen: string[] }

const tidyPath = () => join(fleetTrackersDir(), 'tidy.json')

async function readState(): Promise<TidyState> {
  try {
    const raw: unknown = JSON.parse(await readFile(tidyPath(), 'utf8'))
    if (raw && typeof raw === 'object') {
      const { receipts, keepOpen } = raw as Partial<TidyState>
      return {
        receipts: Array.isArray(receipts) ? receipts : [],
        keepOpen: Array.isArray(keepOpen) ? keepOpen.filter((id) => typeof id === 'string') : []
      }
    }
  } catch {
    // No file yet, or a broken one: start clean; receipts are only a convenience.
  }
  return { receipts: [], keepOpen: [] }
}

let queue: Promise<unknown> = Promise.resolve()

/** Reads, changes and saves the state, one change at a time. */
export function changeTidyState<T>(
  change: (state: TidyState) => { state: TidyState; result: T }
): Promise<T> {
  const next = queue.then(async () => {
    const { state, result } = change(await readState())
    await writeFileAtomic(
      tidyPath(),
      `${JSON.stringify({ ...state, receipts: state.receipts.slice(-KEEP_RECEIPTS) }, null, 2)}\n`
    )
    return result
  })
  queue = next.catch(() => undefined)
  return next
}

export function readTidyState(): Promise<TidyState> {
  return queue.then(readState, readState)
}

type NewReceipt = TidyReceipt extends infer R
  ? R extends TidyReceipt
    ? Omit<R, 'id' | 'at' | 'shown' | 'undone'>
    : never
  : never

export function addReceipt(receipt: NewReceipt): Promise<void> {
  return changeTidyState((state) => ({
    state: {
      ...state,
      receipts: [
        ...state.receipts,
        {
          ...receipt,
          id: randomUUID(),
          at: new Date().toISOString(),
          shown: false,
          undone: false
        } as TidyReceipt
      ]
    },
    result: undefined
  }))
}

/** Receipts no window has shown yet; they count as shown from now on. */
export function takeUnshownReceipts(): Promise<TidyReceipt[]> {
  return changeTidyState((state) => {
    const fresh = state.receipts.filter((receipt) => !receipt.shown)
    return {
      state: {
        ...state,
        receipts: state.receipts.map((receipt) => ({ ...receipt, shown: true }))
      },
      result: fresh
    }
  })
}
