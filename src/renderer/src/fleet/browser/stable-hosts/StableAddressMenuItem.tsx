// Forca fork (LOCAL-258): "Copy stable address" on a workspace's right-click menu, and its https
// form (LOCAL-259).
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { splitWorktreeId } from '../../../../../shared/worktree/id'
import { StableAddressCopyItems } from './StableAddressCopyItems'

export function StableAddressMenuItem({
  worktreeId,
  disabled
}: {
  worktreeId: string
  disabled?: boolean
}): React.JSX.Element | null {
  const repoId = splitWorktreeId(worktreeId)?.repoId ?? null
  // Only workspaces on this Mac have a stable name; an SSH or runtime one does not.
  const local = useAppStoreKey('repos', (repos) => {
    const repo = repos.find((entry) => entry.id === repoId)
    return Boolean(repo) && !repo?.connectionId
  })
  if (!local) {
    return null
  }
  return <StableAddressCopyItems worktreeId={worktreeId} disabled={disabled} />
}
