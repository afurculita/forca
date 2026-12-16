// Forca fork (LOCAL-258): "Copy stable address" on a workspace's right-click menu.
import { Link } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { splitWorktreeId } from '../../../../../shared/worktree/id'
import { copyStableAddress } from './stable-host-actions'

export function StableAddressMenuItem({
  worktreeId,
  disabled
}: {
  worktreeId: string
  disabled?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const repoId = splitWorktreeId(worktreeId)?.repoId ?? null
  // Only workspaces on this Mac have a stable name; an SSH or runtime one does not.
  const local = useAppStoreKey('repos', (repos) => {
    const repo = repos.find((entry) => entry.id === repoId)
    return Boolean(repo) && !repo?.connectionId
  })
  if (!local) {
    return null
  }
  return (
    <DropdownMenuItem onSelect={() => void copyStableAddress(worktreeId)} disabled={disabled}>
      <Link className="size-3.5" />
      {t('fleet.stableHost.copy', 'Copy stable address')}
    </DropdownMenuItem>
  )
}
