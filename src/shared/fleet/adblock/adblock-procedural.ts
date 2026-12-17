// Forca fork: uBlock Origin's procedural hiding rules (`:has-text()`, `:upward()`, `:remove()`,
// `:style()` and the rest), as Brave's engine hands them over in `procedural_actions`
// (fleet/plans/adblock.md, LOCAL-338). This file reads and checks them; the page preload runs them.

export type AdblockProceduralStepType =
  | 'css-selector'
  | 'has-text'
  | 'matches-attr'
  | 'matches-css'
  | 'matches-css-before'
  | 'matches-css-after'
  | 'matches-path'
  | 'min-text-length'
  | 'upward'
  | 'xpath'

export type AdblockProceduralStep = { type: AdblockProceduralStepType; arg: string }

export type AdblockProceduralAction =
  | { type: 'hide' }
  | { type: 'remove' }
  | { type: 'style'; arg: string }
  | { type: 'remove-attr'; arg: string }
  | { type: 'remove-class'; arg: string }

export type AdblockProceduralRule = {
  steps: AdblockProceduralStep[]
  action: AdblockProceduralAction
}

const STEP_TYPES = new Set<string>([
  'css-selector',
  'has-text',
  'matches-attr',
  'matches-css',
  'matches-css-before',
  'matches-css-after',
  'matches-path',
  'min-text-length',
  'upward',
  'xpath'
])

/** Rules per page; a page with more keeps the first ones. */
const RULES_MAX = 500

/**
 * A `:style()` body that can only restyle the element: no way out of its rule, no loads, no
 * old script hooks. uBlock refuses the same things.
 */
export function isSafeAdblockStyle(style: string): boolean {
  return (
    style.trim().length > 0 &&
    !/[{}\\<>]|\/\*|url\s*\(|image-set\s*\(|expression\s*\(|@import|behavior\s*:|-moz-binding/i.test(
      style
    )
  )
}

function parseAction(value: unknown): AdblockProceduralAction | null {
  if (value === undefined || value === null) {
    return { type: 'hide' }
  }
  if (typeof value !== 'object') {
    return null
  }
  const { type, arg } = value as { type?: unknown; arg?: unknown }
  if (type === 'remove') {
    return { type }
  }
  if (typeof arg !== 'string' || arg.length === 0) {
    return null
  }
  if (type === 'style') {
    return isSafeAdblockStyle(arg) ? { type, arg } : null
  }
  return type === 'remove-attr' || type === 'remove-class' ? { type, arg } : null
}

function parseRule(text: string): AdblockProceduralRule | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!value || typeof value !== 'object') {
    return null
  }
  const { selector, action } = value as { selector?: unknown; action?: unknown }
  if (!Array.isArray(selector) || selector.length === 0) {
    return null
  }
  const steps: AdblockProceduralStep[] = []
  for (const step of selector) {
    const { type, arg } = (step ?? {}) as { type?: unknown; arg?: unknown }
    // A step this browser doesn't know drops the whole rule, as a half-read rule could hide too much.
    if (typeof type !== 'string' || !STEP_TYPES.has(type) || typeof arg !== 'string') {
      return null
    }
    steps.push({ type: type as AdblockProceduralStepType, arg })
  }
  const parsed = parseAction(action)
  return parsed ? { steps, action: parsed } : null
}

/** The engine's procedural rules (one JSON text each), read and checked; bad ones are dropped. */
export function parseAdblockProceduralRules(texts: readonly string[]): AdblockProceduralRule[] {
  const rules: AdblockProceduralRule[] = []
  for (const text of texts.slice(0, RULES_MAX)) {
    const rule = parseRule(text)
    if (rule) {
      rules.push(rule)
    }
  }
  return rules
}

export type AdblockTextMatcher = (text: string) => boolean

/**
 * Matches text by a uBlock argument: `/regex/flags`, or plain text (found anywhere, or the
 * whole text with `exact`). Quotes around plain text are dropped. Null for a regex that won't read.
 */
export function adblockTextMatcher(arg: string, exact = false): AdblockTextMatcher | null {
  const regex = /^\/(.+)\/([imsu]*)$/.exec(arg.trim())
  if (regex) {
    try {
      const pattern = new RegExp(regex[1], regex[2])
      return (text) => pattern.test(text)
    } catch {
      return null
    }
  }
  const plain = arg.trim().replace(/^(["'])(.*)\1$/, '$2')
  return exact ? (text) => text === plain : (text) => text.includes(plain)
}

/**
 * Splits `name=value` (`:matches-attr`) or `property: value` (`:matches-css`) into two matchers.
 * A missing value matches anything. Null when either side won't read.
 */
export function adblockPairMatcher(
  arg: string,
  separator: '=' | ':'
): { name: AdblockTextMatcher; value: AdblockTextMatcher } | null {
  // The separator outside a regex: a `/…/` name may hold the separator itself.
  const nameRegex = /^\s*\/(?:[^/\\]|\\.)+\/[imsu]*/.exec(arg)
  const at = arg.indexOf(separator, nameRegex ? nameRegex[0].length : 0)
  const nameText = at === -1 ? arg : arg.slice(0, at)
  const valueText = at === -1 ? '' : arg.slice(at + 1)
  const name = adblockTextMatcher(nameText.trim(), true)
  const value = valueText.trim() ? adblockTextMatcher(valueText.trim(), true) : () => true
  return name && value ? { name, value } : null
}
