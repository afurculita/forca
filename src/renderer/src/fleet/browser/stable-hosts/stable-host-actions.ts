// Forca fork (LOCAL-258): copying a workspace's stable `*.forca.localhost` address.
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { stableAddressFor } from '../../../../../shared/fleet/stable-hosts'
import { copyAddress } from '../new-tab/new-tab-open'

/** The workspace's stable origin, or null when it has none (a remote workspace, or no proxy). */
export async function readStableOrigin(worktreeId: string): Promise<string | null> {
  try {
    return (await window.api.fleet?.devServer.stableAddress(worktreeId)) ?? null
  } catch {
    return null
  }
}

/** Copies the stable address; with a page, it keeps the page's path so the link opens the same page. */
export async function copyStableAddress(
  worktreeId: string,
  pageUrl?: string | null
): Promise<void> {
  const origin = await readStableOrigin(worktreeId)
  if (!origin) {
    toast.error(
      translate('fleet.stableHost.noAddress', 'This workspace has no stable address on this Mac.')
    )
    return
  }
  copyAddress(stableAddressFor(origin, pageUrl))
}
