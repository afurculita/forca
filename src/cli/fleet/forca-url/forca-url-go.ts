// Forca fork (FOR-424): `orca go <url>` sends Forca to a place by its URL (fleet/plans/forca-urls.md).
import type { ForcaUrlOpenResult } from '../../../shared/fleet/forca-url/forca-url-ipc'
import type { CommandHandler } from '../../dispatch/dispatch'
import { printResult } from '../../output/command-result-output'
import { RuntimeClientError } from '../../runtime/connection/types'
import { getOptionalStringFlag } from '../../arguments/flags'

export function formatForcaUrlGo(url: string, result: ForcaUrlOpenResult): string {
  return result.ok
    ? `Opened ${url} in Forca.`
    : `${url} is not a place in Forca. Try forca://settings, forca://tasks/FOR-12 or a file:// or https:// URL.`
}

export const FLEET_FORCA_URL_HANDLERS: Record<string, CommandHandler> = {
  go: async ({ client, json, flags }) => {
    const url = getOptionalStringFlag(flags, 'url')
    if (!url) {
      throw new RuntimeClientError(
        'invalid_argument',
        'orca go takes a URL, like forca://settings.'
      )
    }
    const response = await client.call<ForcaUrlOpenResult>('fleetLinkRouting.goTo', { url })
    printResult(response, json, (result) => formatForcaUrlGo(url, result))
  }
}
