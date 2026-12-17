// Forca fork: focus site rules, today's time on budget sites, "Open for 5 min" passes and the
// reasons given (fleet/plans/focus-tools.md, step 2). Kept in localStorage, one entry per rule, pass,
// reason and day, so windows changing them at once keep each other's.
import { create } from 'zustand'
import {
  FOCUS_OPEN_ANYWAY_MINUTES,
  focusDayKey,
  parseFocusSiteRule,
  type FocusSiteMode,
  type FocusSiteRule
} from '../../../../shared/fleet/focus/focus-sites'
import { isStoredRecord } from '../../../../shared/fleet/focus/focus-session'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.focusSites.v1'
const KEEP_DAYS = 30
const MAX_REASONS = 100

export type FocusReason = { at: number; site: string; reason: string }

type Saved = {
  rules: Record<string, FocusSiteRule>
  /** Day ("2026-12-17") -> rule id -> seconds on that rule's site. */
  usage: Record<string, Record<string, number>>
  /** Rule id -> until when it is let through. */
  allows: Record<string, number>
  reasons: Record<string, FocusReason>
}

function numbers(value: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (isStoredRecord(value)) {
    for (const [key, entry] of Object.entries(value)) {
      if (typeof entry === 'number' && Number.isFinite(entry)) {
        out[key] = entry
      }
    }
  }
  return out
}

function parseSaved(value: unknown): Saved {
  const raw = isStoredRecord(value) ? value : {}
  const rules: Record<string, FocusSiteRule> = {}
  for (const [id, entry] of Object.entries(isStoredRecord(raw.rules) ? raw.rules : {})) {
    const rule = parseFocusSiteRule(entry)
    if (rule && rule.id === id) {
      rules[id] = rule
    }
  }
  const usage: Record<string, Record<string, number>> = {}
  for (const [day, entry] of Object.entries(isStoredRecord(raw.usage) ? raw.usage : {})) {
    usage[day] = numbers(entry)
  }
  const reasons: Record<string, FocusReason> = {}
  for (const [id, entry] of Object.entries(isStoredRecord(raw.reasons) ? raw.reasons : {})) {
    if (
      isStoredRecord(entry) &&
      typeof entry.at === 'number' &&
      typeof entry.site === 'string' &&
      typeof entry.reason === 'string'
    ) {
      reasons[id] = { at: entry.at, site: entry.site, reason: entry.reason }
    }
  }
  return { rules, usage, allows: numbers(raw.allows), reasons }
}

type FocusSitesState = Saved & {
  /** Adds a rule, or changes the mode of the rule already there for that site. */
  addRule: (site: string, mode: FocusSiteMode, minutes?: number) => void
  removeRule: (id: string) => void
  setRule: (id: string, change: Partial<Pick<FocusSiteRule, 'mode' | 'minutes'>>) => void
  /** Counts seconds on the given rules' sites today. */
  addUsage: (ruleIds: readonly string[], seconds: number, now: number) => void
  /** "Open for 5 min", with the reason given. */
  openAnyway: (rule: FocusSiteRule, reason: string, now: number) => void
}

const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSaved,
  split: (path) =>
    path.length === 0 ||
    (path.length === 1 && ['rules', 'usage', 'allows', 'reasons'].includes(path[0] ?? '')) ||
    (path.length === 2 && path[0] === 'usage')
})

function withoutOldDays(
  usage: Record<string, Record<string, number>>,
  now: number
): Record<string, Record<string, number>> {
  const oldest = focusDayKey(now - KEEP_DAYS * 24 * 3600_000)
  return Object.fromEntries(Object.entries(usage).filter(([day]) => day >= oldest))
}

export const useFocusSites = create<FocusSitesState>((set, get) => ({
  ...shared.load(),
  addRule: (site, mode, minutes) => {
    const rule = parseFocusSiteRule({
      id: createNonSecureContextUuid(),
      site,
      mode,
      minutes
    })
    if (!rule) {
      return
    }
    const existing = Object.values(get().rules).find((r) => r.site === rule.site)
    const next = existing ? { ...rule, id: existing.id } : rule
    set({ rules: { ...get().rules, [next.id]: next } })
    shared.save()
  },
  removeRule: (id) => {
    const rules = { ...get().rules }
    const allows = { ...get().allows }
    delete rules[id]
    delete allows[id]
    set({ rules, allows })
    shared.save()
  },
  setRule: (id, change) => {
    const rule = get().rules[id]
    const next = rule ? parseFocusSiteRule({ ...rule, ...change }) : null
    if (next) {
      set({ rules: { ...get().rules, [id]: next } })
      shared.save()
    }
  },
  addUsage: (ruleIds, seconds, now) => {
    if (ruleIds.length === 0 || seconds <= 0) {
      return
    }
    const day = focusDayKey(now)
    const today = { ...get().usage[day] }
    for (const id of ruleIds) {
      today[id] = (today[id] ?? 0) + seconds
    }
    set({ usage: withoutOldDays({ ...get().usage, [day]: today }, now) })
    shared.save()
  },
  openAnyway: (rule, reason, now) => {
    const reasons = {
      ...get().reasons,
      [createNonSecureContextUuid()]: { at: now, site: rule.site, reason }
    }
    const ids = Object.keys(reasons)
    for (const id of ids
      .sort((a, b) => reasons[a].at - reasons[b].at)
      .slice(0, Math.max(0, ids.length - MAX_REASONS))) {
      delete reasons[id]
    }
    set({
      allows: { ...get().allows, [rule.id]: now + FOCUS_OPEN_ANYWAY_MINUTES * 60_000 },
      reasons
    })
    shared.save()
  }
}))

shared.connect(
  () => {
    const { rules, usage, allows, reasons } = useFocusSites.getState()
    return { rules, usage, allows, reasons }
  },
  (value) => useFocusSites.setState(value)
)

export function focusRulesInOrder(rules: Record<string, FocusSiteRule>): FocusSiteRule[] {
  return Object.values(rules).sort((a, b) => a.site.localeCompare(b.site))
}
