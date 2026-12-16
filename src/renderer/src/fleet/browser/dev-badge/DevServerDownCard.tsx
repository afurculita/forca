import { useState } from 'react'
import { Play, SquareTerminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { revealTerminalPane } from '@/lib/workspace/activation/reveal-terminal-pane'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { localPageAddress } from '../../../../../shared/fleet/local-pages'
import { findTerminalTab } from './dev-badge-model'
import { useRememberedDevServer } from './dev-server-memory'
import { useLocalNameIsThisMac } from './use-local-name-is-this-mac'
import { startRememberedDevServer, type DevServerStartResult } from './dev-server-start'

/** The port of a page on this Mac; a `.local` name counts only once it is known to be this Mac. */
function portOf(url: string, localNameIsThisMac: boolean): number | null {
  const address = localPageAddress(url)
  if (!address || (address.kind === 'local-name' && !localNameIsThisMac)) {
    return null
  }
  return address.port
}

/**
 * Forca fork (LOCAL-256): on the "not running" page of a local address, says what last ran on
 * that port and where, and can start it again or open its terminal. The page itself already
 * reloads when the server answers.
 */
export function DevServerDownCard({ url }: { url: string }): React.JSX.Element | null {
  const t = useTranslate()
  const localNameIsThisMac = useLocalNameIsThisMac(url)
  const entry = useRememberedDevServer(portOf(url, localNameIsThisMac))
  const [started, setStarted] = useState<DevServerStartResult | null>(null)
  const tabId = useAppStoreFields(['ptyIdsByTabId', 'tabsByWorktree'], (state) =>
    entry?.ptyId
      ? (findTerminalTab(entry.ptyId, entry.worktreeId, state.ptyIdsByTabId, state.tabsByWorktree)
          ?.tabId ?? null)
      : null
  )
  if (!entry) {
    return null
  }
  return (
    <div data-forca-dev-server-down="" className="mt-5 rounded-md border border-border/70 p-3">
      <p className="text-sm text-foreground">
        {t('fleet.devServerDown.lastRun', 'Last started by {{command}} in {{workspace}}.', {
          command: entry.command,
          workspace: entry.worktreeName
        })}
      </p>
      {entry.cwd ? (
        <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{entry.cwd}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={started !== null && started !== 'failed'}
          onClick={() => {
            void startRememberedDevServer(entry).then(setStarted)
          }}
        >
          <Play />
          {t('fleet.devServerDown.start', 'Start it')}
        </Button>
        {tabId ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              revealTerminalPane({
                worktreeId: entry.worktreeId,
                tabId,
                leafId: null,
                executionHostId: null
              })
            }
          >
            <SquareTerminal />
            {t('fleet.devServerDown.openTerminal', 'Open its terminal')}
          </Button>
        ) : null}
      </div>
      {started === 'same-terminal' || started === 'new-terminal' ? (
        <p role="status" className="mt-2 text-xs text-muted-foreground">
          {started === 'same-terminal'
            ? t(
                'fleet.devServerDown.startedSame',
                'Started in its terminal. This page reloads when the server answers.'
              )
            : t(
                'fleet.devServerDown.startedNew',
                'Started in a new terminal. This page reloads when the server answers.'
              )}
        </p>
      ) : started === 'failed' ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {t('fleet.devServerDown.failed', 'Its workspace is gone, so it could not start.')}
        </p>
      ) : null}
    </div>
  )
}
