import type { ClaudeProfileRead } from '../../claude-profile-paths'
import { withBlockedClaudeTools } from './claude-profile-blocked-tools'

// Forca fork: when the default home changes `permissions`, merge its rule lists into the profile
// copy instead of replacing them, so "always allow" rules Claude saved in the profile survive.

type SettingsObject = Record<string, unknown>
type SettingsRead = ClaudeProfileRead<SettingsObject>
type MergeSettings = (
  defaults: SettingsObject,
  digests: Record<string, string>,
  current: SettingsRead,
  lastSync: SettingsRead
) => SettingsObject

const RULE_LIST_NAMES = ['allow', 'ask', 'deny', 'additionalDirectories'] as const
type RuleLists = Partial<Record<(typeof RULE_LIST_NAMES)[number], string[]>>

// The sync record keeps the lists last synced under this key, next to the digests. Rule strings
// are not secrets, so storing them is fine.
const SYNCED_RULES_KEY = 'forca.permissionRules'

function isObject(value: unknown): value is SettingsObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unique(rules: string[]): string[] {
  return [...new Set(rules)]
}

// An absent list is empty. Anything but an array of strings is malformed (null).
function ruleList(owner: SettingsObject, name: string): string[] | null {
  const value: unknown = owner[name]
  if (value === undefined) {
    return []
  }
  if (!Array.isArray(value)) {
    return null
  }
  const entries: unknown[] = value
  const rules: string[] = []
  for (const entry of entries) {
    if (typeof entry !== 'string') {
      return null
    }
    rules.push(entry)
  }
  return rules
}

// An absent `permissions` key is an empty one. A non-object one is malformed (null).
function permissionsOf(settings: SettingsObject): SettingsObject | null {
  const value: unknown = settings.permissions
  if (value === undefined) {
    return {}
  }
  return isObject(value) ? value : null
}

function readRuleLists(owner: SettingsObject): RuleLists {
  const lists: RuleLists = {}
  for (const name of RULE_LIST_NAMES) {
    const rules = ruleList(owner, name)
    if (rules) {
      lists[name] = unique(rules)
    }
  }
  return lists
}

/**
 * Three-way merge of one rule list. Without a base (first sync) every profile-only rule stays.
 * Order: the default home's rules first, then the profile-only ones, without duplicates.
 */
export function mergeRuleList(
  defaults: string[],
  profile: string[],
  base: string[] | undefined
): string[] {
  const inProfile = new Set(profile)
  const inDefaults = new Set(defaults)
  const inBase = new Set(base)
  // A base rule the profile dropped stays dropped unless the default home changed it.
  const fromDefaults = defaults.filter((rule) => !base || !inBase.has(rule) || inProfile.has(rule))
  const profileOnly = profile.filter((rule) => !inDefaults.has(rule) && !inBase.has(rule))
  return unique([...fromDefaults, ...profileOnly])
}

function mergePermissions(
  defaults: SettingsObject,
  profile: SettingsObject,
  base: RuleLists | undefined
): SettingsObject {
  // Other fields, like `defaultMode`, keep the default home's value, as before.
  const merged: SettingsObject = { ...defaults }
  for (const name of RULE_LIST_NAMES) {
    const fromDefaults = ruleList(defaults, name)
    const fromProfile = ruleList(profile, name)
    if (!fromDefaults || !fromProfile) {
      continue // A malformed list on either side: the default home's value wins, as before.
    }
    const rules = mergeRuleList(fromDefaults, fromProfile, base?.[name])
    if (rules.length > 0 || Object.hasOwn(defaults, name)) {
      merged[name] = rules
    }
  }
  return merged
}

function withoutSyncedRules(lastSync: SettingsRead): SettingsRead {
  if (lastSync.kind !== 'present' || !Object.hasOwn(lastSync.value, SYNCED_RULES_KEY)) {
    return lastSync
  }
  const { [SYNCED_RULES_KEY]: _rules, ...digests } = lastSync.value
  return { kind: 'present', value: digests }
}

function syncedRules(lastSync: SettingsRead): RuleLists | undefined {
  const stored: unknown = lastSync.kind === 'present' ? lastSync.value[SYNCED_RULES_KEY] : undefined
  return isObject(stored) ? readRuleLists(stored) : undefined
}

/**
 * Runs upstream's merge, then merges the `permissions` rule lists when the default home changed
 * them. The result always denies Claude's own publishing tools (claude-profile-blocked-tools.ts).
 */
export function mergeSettingsKeepingProfileRules(
  mergeSettings: MergeSettings,
  defaults: SettingsObject,
  digests: Record<string, string>,
  current: SettingsRead,
  lastSync: SettingsRead
): SettingsObject {
  return withBlockedClaudeTools(
    mergeKeepingProfileRules(mergeSettings, defaults, digests, current, lastSync)
  )
}

function mergeKeepingProfileRules(
  mergeSettings: MergeSettings,
  defaults: SettingsObject,
  digests: Record<string, string>,
  current: SettingsRead,
  lastSync: SettingsRead
): SettingsObject {
  const lastDigests = withoutSyncedRules(lastSync)
  const settings = mergeSettings(defaults, digests, current, lastDigests)
  if (current.kind !== 'present') {
    return settings
  }
  const replaced =
    lastDigests.kind !== 'present' || lastDigests.value.permissions !== digests.permissions
  const fromDefaults = permissionsOf(defaults)
  const fromProfile = permissionsOf(current.value)
  if (!replaced || !fromDefaults || !fromProfile) {
    return settings
  }
  const merged = mergePermissions(fromDefaults, fromProfile, syncedRules(lastSync))
  if (Object.keys(merged).length > 0 || Object.hasOwn(defaults, 'permissions')) {
    settings.permissions = merged
  } else {
    delete settings.permissions
  }
  return settings
}

/** The sync record: the digests plus the rule lists synced this time, when they are readable. */
export function withSyncedRules(
  digests: Record<string, string>,
  defaults: SettingsObject
): Record<string, unknown> {
  const permissions = permissionsOf(defaults)
  return permissions ? { ...digests, [SYNCED_RULES_KEY]: readRuleLists(permissions) } : digests
}
