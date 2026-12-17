import { useMemo, useState } from 'react'
import { ArrowRight, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { findDevServerPort, otherServingWorkspace } from './dev-badge-model'
import { useLocalNameIsThisMac } from './use-local-name-is-this-mac'

const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget({ kind: 'local' })

// Dismissed for this app run, per tab and serving workspace: a new owner warns again.
const dismissed = new Set<string>()

/**
 * Forca fork (LOCAL-257): a thin bar under the address bar when another workspace's process
 * serves this local page. Two branches often share port 3000, so the page may be the wrong code.
 */
export function WrongWorkspaceBar({
  browserPageId,
  worktreeId,
  url
}: {
  browserPageId: string
  worktreeId: string
  url: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const ports = useAppStoreKey('workspacePortScansByKey', (scans) => scans[LOCAL_SCAN_KEY]?.ports)
  const localNameIsThisMac = useLocalNameIsThisMac(url)
  const other = useMemo(
    () => otherServingWorkspace(findDevServerPort(url, ports, localNameIsThisMac), worktreeId),
    [url, ports, localNameIsThisMac, worktreeId]
  )
  const [, setDismissCount] = useState(0)
  const key = other ? `${browserPageId}:${other.worktreeId}` : null
  if (!other || !key || dismissed.has(key)) {
    return null
  }
  return (
    <div
      role="status"
      data-forca-wrong-workspace
      className="flex items-center gap-2 border-b border-border bg-status-warning-background px-3 py-1 text-xs"
    >
      <TriangleAlert className="size-3.5 shrink-0 text-status-warning-text" />
      <span className="min-w-0 flex-1 truncate">
        {t(
          'fleet.wrongWorkspace.message',
          'This page is served by {{workspace}}, not by this workspace.',
          { workspace: other.name }
        )}
      </span>
      <Button
        type="button"
        size="xs"
        variant="ghost"
        onClick={() => activateAndRevealWorktree(other.worktreeId)}
      >
        {t('fleet.wrongWorkspace.switchTo', 'Switch to it')}
        <ArrowRight className="size-3" />
      </Button>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label={t('fleet.wrongWorkspace.dismiss', 'Dismiss')}
        onClick={() => {
          dismissed.add(key)
          setDismissCount((count) => count + 1)
        }}
      >
        <X className="size-3" />
      </Button>
    </div>
  )
}
