import type { Translate } from '@/i18n/use-translate'
import type { RelayServerAddressError } from '../../../../../shared/fleet/relay-server'

/** The company, not the app: a word joiner keeps forca-brand from showing it as Forca. */
export const ORCA_NAME = 'Or\u2060ca'

export function relayAddressErrorText(
  error: RelayServerAddressError,
  allowLoopbackHttp: boolean,
  t: Translate
): string {
  if (error === 'empty') {
    return t('fleet.relayServer.errorEmpty', 'Enter an address.')
  }
  if (error === 'invalid') {
    return t('fleet.relayServer.errorInvalid', 'This is not a web address.')
  }
  if (error === 'has-path') {
    return t(
      'fleet.relayServer.errorPath',
      'Use only the server address, with nothing after the name, like https://relay.example.com.'
    )
  }
  return allowLoopbackHttp
    ? t(
        'fleet.relayServer.errorHttpsDev',
        'Use an address that starts with https://. Plain http works only for this computer (localhost).'
      )
    : t('fleet.relayServer.errorHttps', 'Use an address that starts with https://.')
}

export function hostOf(origin: string): string {
  return URL.canParse(origin) ? new URL(origin).host : origin
}
