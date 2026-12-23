// Forca fork: what Forca keeps on this computer for the essential sites (fleet/plans/
// essential-sites.md, step 8, FOR-402): video transcripts and Wikipedia articles read. They are too
// big for localStorage (which holds the app's settings), so they live in IndexedDB, each store
// capped: the oldest entries go first.
type KeptStore = 'transcripts' | 'articles' | 'peeks'

const DB_NAME = 'forca-kept'
const DB_VERSION = 1
const STORES: readonly KeptStore[] = ['transcripts', 'articles', 'peeks']

let opening: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null)
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      for (const name of STORES) {
        if (!request.result.objectStoreNames.contains(name)) {
          request.result.createObjectStore(name, { keyPath: 'key' }).createIndex('at', 'at')
        }
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
    request.onblocked = () => resolve(null)
  })
  return opening
}

function done(request: IDBRequest): Promise<unknown> {
  return new Promise((resolve) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
  })
}

/** The kept value for a key, when it is one `isValue` accepts; null otherwise or on any failure. */
export async function keptGet<T>(
  store: KeptStore,
  key: string,
  isValue: (value: unknown) => value is T
): Promise<{ value: T; at: number } | null> {
  const db = await openDb()
  if (!db) {
    return null
  }
  try {
    const row = await done(db.transaction(store).objectStore(store).get(key))
    if (row && typeof row === 'object' && 'value' in row && 'at' in row) {
      const at = typeof row.at === 'number' ? row.at : 0
      return isValue(row.value) ? { value: row.value, at } : null
    }
  } catch {
    // A closed or broken database: nothing kept.
  }
  return null
}

/** Keeps a value (newest first) and drops the oldest past `max`. */
export async function keptPut(
  store: KeptStore,
  key: string,
  value: unknown,
  max: number
): Promise<void> {
  const db = await openDb()
  if (!db) {
    return
  }
  try {
    const tx = db.transaction(store, 'readwrite')
    const objects = tx.objectStore(store)
    objects.put({ key, at: Date.now(), value })
    const count = await done(objects.count())
    let extra = typeof count === 'number' ? count - max : 0
    if (extra > 0) {
      const cursor = objects.index('at').openCursor()
      cursor.onsuccess = () => {
        const at = cursor.result
        if (at && extra > 0) {
          at.delete()
          extra -= 1
          at.continue()
        }
      }
    }
  } catch {
    // Storage full or blocked: nothing kept this time.
  }
}
