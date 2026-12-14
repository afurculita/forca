// Forca fork: `orca settings get [key]` and `orca settings set <key> <value>` over settings.get/update.
import { getOptionalStringFlag, getRequiredStringFlagAllowingEmpty } from '../../arguments/flags'
import type { CommandHandler } from '../../dispatch/dispatch'
import { printResult } from '../../output/command-result-output'
import {
  formatSettingValue,
  settingUpdate,
  unknownSettingError,
  writableSettingKeys
} from './settings-values'

type SettingsResult = { settings: Record<string, unknown> }

export const FLEET_SETTINGS_HANDLERS: Record<string, CommandHandler> = {
  'settings get': async ({ client, flags, json }) => {
    const key = getOptionalStringFlag(flags, 'key')
    const response = await client.call<SettingsResult>('settings.get')
    const { settings } = response.result
    const writable = writableSettingKeys()
    if (key === undefined) {
      const keys = [...new Set([...Object.keys(settings), ...writable])].sort()
      printResult({ ...response, result: { settings } }, json, () =>
        keys
          .map((name) => {
            const readOnly = writable.includes(name) ? '' : ' (read-only)'
            return `${name}${readOnly} = ${formatSettingValue(settings[name])}`
          })
          .join('\n')
      )
      return
    }
    if (!(key in settings) && !writable.includes(key)) {
      throw unknownSettingError(key, [...new Set([...Object.keys(settings), ...writable])])
    }
    const value = settings[key] ?? null
    printResult({ ...response, result: { key, value } }, json, () => formatSettingValue(value))
  },
  'settings set': async ({ client, flags, json }) => {
    const key = getRequiredStringFlagAllowingEmpty(flags, 'key')
    const raw = getRequiredStringFlagAllowingEmpty(flags, 'value')
    const update = settingUpdate(key, raw)
    const response = await client.call<SettingsResult>('settings.update', update, {
      timeoutMs: 15_000
    })
    const value = response.result.settings[key] ?? null
    printResult(
      { ...response, result: { key, value } },
      json,
      () => `${key} = ${formatSettingValue(value)}`
    )
  }
}
