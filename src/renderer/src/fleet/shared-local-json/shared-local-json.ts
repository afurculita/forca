/**
 * Forca fork: a JSON value in localStorage that several windows change at once. Every full window
 * shares one localStorage, so writing a whole object back would undo what the other windows saved.
 *
 * The value is cut into entries (a path of keys -> a value) as deep as `split` says, for example
 * one entry per chat or per setting. Each window remembers what it last read (`base`). On save it
 * re-reads the stored value and writes back only the entries this window changed or deleted since
 * `base`; on another window's save (the `storage` event) it takes the stored value and keeps its own
 * unsaved changes on top.
 */

/** Whether to cut the object at `path` into one entry per key, instead of keeping it whole. */
export type SplitRule = (path: readonly string[]) => boolean

type Entries = Map<string, { path: string[]; value: unknown }>

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function entryKey(path: readonly string[]): string {
  return JSON.stringify(path)
}

/** The value's entries; nothing for undefined. */
export function flattenJson(value: unknown, split: SplitRule, path: string[] = []): Entries {
  const entries: Entries = new Map()
  if (value === undefined) {
    return entries
  }
  if (isPlainObject(value) && split(path)) {
    for (const [key, child] of Object.entries(value)) {
      for (const [childKey, entry] of flattenJson(child, split, [...path, key])) {
        entries.set(childKey, entry)
      }
    }
    return entries
  }
  entries.set(entryKey(path), { path, value })
  return entries
}

function childObject(node: Record<string, unknown>, key: string): Record<string, unknown> {
  const next = node[key]
  if (isPlainObject(next)) {
    return next
  }
  const made: Record<string, unknown> = {}
  node[key] = made
  return made
}

/** Builds the value back from entries; undefined when there are none. */
export function unflattenJson(entries: Entries): unknown {
  let root: unknown = undefined
  for (const { path, value } of entries.values()) {
    const last = path.at(-1)
    if (last === undefined) {
      root = value
      continue
    }
    const top: Record<string, unknown> = isPlainObject(root) ? root : {}
    root = top
    let node = top
    for (const key of path.slice(0, -1)) {
      node = childObject(node, key)
    }
    node[last] = value
  }
  return root
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Whether one path starts with the other: they cannot both be entries. */
function overlaps(a: readonly string[], b: readonly string[]): boolean {
  const length = Math.min(a.length, b.length)
  return a.slice(0, length).every((key, index) => key === b[index])
}

/**
 * Three-way merge: `stored` with this window's changes from `base` to `local` laid on top.
 * Entries this window did not touch keep whatever another window stored.
 */
export function mergeSharedJson(
  base: unknown,
  local: unknown,
  stored: unknown,
  split: SplitRule
): unknown {
  const before = flattenJson(base, split)
  const mine = flattenJson(local, split)
  const result = flattenJson(stored, split)
  for (const [key, entry] of mine) {
    const was = before.get(key)
    if (was && sameJson(was.value, entry.value)) {
      continue
    }
    for (const [otherKey, other] of result) {
      if (otherKey !== key && overlaps(other.path, entry.path)) {
        result.delete(otherKey)
      }
    }
    result.set(key, entry)
  }
  for (const key of before.keys()) {
    if (!mine.has(key)) {
      result.delete(key)
    }
  }
  return unflattenJson(result)
}

/** Reads stored JSON; undefined when it is missing or broken. */
export function parseStoredJson(raw: string | null | undefined): unknown {
  if (!raw) {
    return undefined
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed
  } catch {
    return undefined
  }
}

/** The plain JSON form of a value, as it would be stored. */
function toJson(value: unknown): unknown {
  return value === undefined ? undefined : parseStoredJson(JSON.stringify(value))
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

export type SharedLocalJson<T> = {
  /** The stored value now, read once at start. It becomes this window's base. */
  load: () => T
  /**
   * Wires the store in: `current` reads this window's saved fields, `apply` takes a merged value
   * that differs from them. Listens for other windows' saves and saves at once on `pagehide`.
   */
  connect: (current: () => T, apply: (value: T) => void) => () => void
  /** Saves after the delay (at once with no delay). */
  save: () => void
  /** Saves now when a save is waiting. */
  flush: () => void
  /** Another window stored this (the `storage` event's new value). */
  receive: (raw: string | null) => void
}

export function createSharedLocalJson<T>(options: {
  key: string
  parse: (raw: unknown) => T
  split: SplitRule
  /** Waits this long so a burst of changes is one write. */
  delayMs?: number
  storage?: Storage
}): SharedLocalJson<T> {
  const { key, parse, split, delayMs = 0 } = options
  const storage = (): Storage | undefined => options.storage ?? globalThis.localStorage
  let base: unknown = undefined
  let current: (() => T) | null = null
  let apply: ((value: T) => void) | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let waiting = false

  const readStored = (): unknown => {
    try {
      return parseStoredJson(storage()?.getItem(key))
    } catch {
      return undefined
    }
  }

  /** Takes a merged value into the store when it differs from what the store holds. */
  const take = (merged: unknown, local: unknown): void => {
    if (apply && !sameJson(merged, local)) {
      apply(parse(merged))
    }
  }

  const flush = (): void => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    if (!waiting || !current) {
      return
    }
    waiting = false
    const local = toJson(current())
    const merged = mergeSharedJson(base, local, readStored(), split)
    try {
      storage()?.setItem(key, JSON.stringify(merged))
    } catch {
      // Storage full or blocked: the change still holds for this window.
    }
    base = merged
    take(merged, local)
  }

  const receive = (raw: string | null): void => {
    const stored = parseStoredJson(raw)
    if (!current) {
      base = stored
      return
    }
    const local = toJson(current())
    // This window's unsaved changes stay on top; its waiting save writes them later.
    const merged = waiting ? mergeSharedJson(base, local, stored, split) : stored
    base = stored
    take(merged, local)
  }

  const onStorage = (event: StorageEvent): void => {
    if ((event.key === key || event.key === null) && event.storageArea === storage()) {
      receive(event.key === null ? null : event.newValue)
    }
  }

  return {
    load: () => {
      base = readStored()
      return parse(base)
    },
    connect: (read, write) => {
      current = read
      apply = write
      // Test harnesses stub window as a plain object.
      const target =
        typeof window === 'undefined' || typeof window.addEventListener !== 'function'
          ? null
          : window
      target?.addEventListener('storage', onStorage)
      target?.addEventListener('pagehide', flush)
      return () => {
        flush()
        target?.removeEventListener('storage', onStorage)
        target?.removeEventListener('pagehide', flush)
        current = null
        apply = null
      }
    },
    save: () => {
      waiting = true
      if (delayMs <= 0) {
        flush()
      } else if (timer === null) {
        timer = setTimeout(flush, delayMs)
      }
    },
    flush,
    receive
  }
}
