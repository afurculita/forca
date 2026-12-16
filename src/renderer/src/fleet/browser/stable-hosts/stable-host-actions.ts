// Forca fork (LOCAL-258): copying a workspace's stable `*.forca.localhost` address. LOCAL-259 adds
// the https one, which only Forca's own tabs trust.
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import {
  stableAddressFor,
  type StableAddressScheme
} from '../../../../../shared/fleet/stable-hosts'
import { copyAddress } from '../new-tab/new-tab-open'

/** The workspace's stable origin, or null when it has none (a remote workspace, or no proxy). */
export async function readStableOrigin(
  worktreeId: string,
  scheme: StableAddressScheme = 'http'
): Promise<string | null> {
  try {
    return (await window.api.fleet?.devServer.stableAddress(worktreeId, scheme)) ?? null
  } catch {
    return null
  }
}

/** Copies the stable address; with a page, it keeps the page's path so the link opens the same page. */
export async function copyStableAddress(
  worktreeId: string,
  pageUrl?: string | null,
  scheme: StableAddressScheme = 'http'
): Promise<void> {
  const origin = await readStableOrigin(worktreeId, scheme)
  if (!origin) {
    toast.error(
      translate('fleet.stableHost.noAddress', 'This workspace has no stable address on this Mac.')
    )
    return
  }
  copyAddress(stableAddressFor(origin, pageUrl))
}
