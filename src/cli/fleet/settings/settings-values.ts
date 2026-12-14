// Forca fork: reading `orca settings set` values and checking keys before they reach the host.
import { SettingsUpdate } from '../../../shared/rpc-contract/client-ui/client-settings-params'
import { RuntimeClientError } from '../../runtime/connection/types'
import { closeMatches } from '../close-matches'

/** JSON when the text parses as JSON (true, 42, null, [..], {..}, "quoted"), else the text itself. */
export function parseSettingValue(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

/** The keys `settings.update` accepts. */
export function writableSettingKeys(): string[] {
  return Object.keys(SettingsUpdate.unwrap().shape).sort()
}

export function unknownSettingError(key: string, keys: readonly string[]): RuntimeClientError {
  const suggestions = closeMatches(key, keys)
  const hint = suggestions.length
    ? ` Close matches: ${suggestions.join(', ')}.`
    : ' Run `orca settings get` to list them.'
  return new RuntimeClientError('invalid_argument', `Unknown setting: ${key}.${hint}`, {
    suggestions,
    nextSteps: ['Run `orca settings get` to list the settings.']
  })
}

/** The `settings.update` params for one key, or an error a person can act on. */
export function settingUpdate(key: string, raw: string): Record<string, unknown> {
  const keys = writableSettingKeys()
  if (!keys.includes(key)) {
    throw unknownSettingError(key, keys)
  }
  const value = parseSettingValue(raw)
  const parsed = SettingsUpdate.safeParse({ [key]: value })
  if (!parsed.success) {
    const reason = parsed.error.issues.map((issue) => issue.message).join('; ')
    throw new RuntimeClientError('invalid_argument', `Invalid value for ${key}: ${reason}`)
  }
  // Some keys drop a value they cannot use instead of failing; sending it would change nothing.
  if (Object.entries(parsed.data).find(([name]) => name === key)?.[1] === undefined) {
    throw new RuntimeClientError('invalid_argument', `Invalid value for ${key}: ${raw}`)
  }
  return { [key]: value }
}

/** How one value reads in a terminal: text as is, anything else as compact JSON. */
export function formatSettingValue(value: unknown): string {
  if (value === undefined) {
    return '(not set)'
  }
  return typeof value === 'string' ? value : JSON.stringify(value)
}
