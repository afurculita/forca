// Forca fork: Local task keys like FOR-12. Each project has its own prefix; LOCAL-12 and older
// prefixes stay second names for the same task (fleet/plans/task-keys-features.md, phase 1).
import type { LocalKeys } from './tracker-types'

/** The prefix every project had before prefixes; it still names each project's own tasks. */
export const OLD_LOCAL_PREFIX = 'LOCAL'

const KEY = /^([A-Za-z]{2,6})-(\d+)$/
const PREFIX = /^[A-Z]{2,6}$/

/** "for-12" gives { prefix: 'FOR', id: '12' }; anything else gives null. */
export function parseTaskKey(text: string): { prefix: string; id: string } | null {
  const match = KEY.exec(text.trim())
  return match ? { prefix: match[1].toUpperCase(), id: String(Number(match[2])) } : null
}

export function taskKey(keys: Pick<LocalKeys, 'prefix'>, id: string | number): string {
  return `${keys.prefix}-${id}`
}

/** Every prefix that names this project's tasks: the current one, older ones, then LOCAL. */
export function prefixesOf(keys: LocalKeys): string[] {
  return [...new Set([keys.prefix, ...keys.old, OLD_LOCAL_PREFIX])]
}

/** Every key that names task `id`: FOR-12, older prefixes, LOCAL-12. */
export function keyNames(keys: LocalKeys, id: string | number): string[] {
  return prefixesOf(keys).map((prefix) => `${prefix}-${id}`)
}

/** Why `text` cannot be a prefix, or null when it can (after it is upper-cased). */
export function prefixProblem(text: string): string | null {
  const prefix = text.trim().toUpperCase()
  if (!PREFIX.test(prefix)) {
    return 'A key prefix is 2 to 6 letters, A to Z, like FOR or AVO.'
  }
  if (prefix === OLD_LOCAL_PREFIX) {
    return 'LOCAL already names every project’s old keys. Pick another prefix.'
  }
  return null
}

/** The prefix a new project gets: the first letters of its name, longer or changed on a clash. */
export function defaultPrefix(name: string, taken: ReadonlySet<string>): string {
  const letters = name
    .normalize('NFKD')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
  const base = letters.length >= 2 ? letters : `${letters}PRJ`
  const free = (candidate: string) => !taken.has(candidate) && candidate !== OLD_LOCAL_PREFIX
  for (let length = Math.min(3, base.length); length <= Math.min(6, base.length); length++) {
    if (free(base.slice(0, length))) {
      return base.slice(0, length)
    }
  }
  const head = base.slice(0, 2)
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (const a of abc) {
    if (free(head + a)) {
      return head + a
    }
  }
  for (const a of abc) {
    for (const b of abc) {
      if (free(head + a + b)) {
        return head + a + b
      }
    }
  }
  // 700 clashes on one name is not reachable in practice.
  return `${head}ZZZZ`
}
