import { Columns2, Copy } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useLocalhostLabelRouteForPort } from '@/lib/workspace-ports/workspace-port-localhost-label-selector'
import { browserUrlForPort } from '@/lib/workspace-ports/workspace-port-urls'
import { resolveWorkspacePortBrowserUrl } from '@/lib/workspace-ports/workspace-port-actions'
import { BrowserNewTabServerRow } from '@/components/browser-pane/new-tab/browser-new-tab-server-row'
import type { BrowserNewTabServer } from '@/components/browser-pane/new-tab/use-browser-new-tab-servers'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { FleetIconAction, FleetRowWithActions } from './new-tab-ui'
import { copyAddress, openUrlInSplit } from './new-tab-open'

/** Upstream's dev server row, plus "open in a split" and "copy address". */
export function FleetServerRow({
  worktreeId,
  server,
  runtimeTarget,
  openInPlace,
  showOwner = false,
  onOpenUrl
}: {
  worktreeId: string
  server: BrowserNewTabServer
  runtimeTarget: RuntimeClientTarget
  openInPlace: boolean
  showOwner?: boolean
  onOpenUrl: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const localhostLabelRoute = useLocalhostLabelRouteForPort(server.port)
  const openSplit = async (): Promise<void> => {
    const url = await resolveWorkspacePortBrowserUrl({
      port: server.port,
      runtimeTarget,
      localhostLabelRoute
    })
    openUrlInSplit(worktreeId, url)
  }
  return (
    <FleetRowWithActions
      row={
        <BrowserNewTabServerRow
          server={server}
          runtimeTarget={runtimeTarget}
          openInPlace={openInPlace}
          showOwner={showOwner}
          onOpenUrl={onOpenUrl}
        />
      }
      actions={
        <>
          {/* A page on another machine cannot reach this port from a split here. */}
          {openInPlace ? (
            <FleetIconAction
              label={t('fleet.browserNewTab.openInSplit', 'Open in a split')}
              onClick={() => void openSplit()}
            >
              <Columns2 className="size-3.5" />
            </FleetIconAction>
          ) : null}
          <FleetIconAction
            label={t('fleet.browserNewTab.copyAddress', 'Copy address')}
            onClick={() => copyAddress(browserUrlForPort(server.port))}
          >
            <Copy className="size-3.5" />
          </FleetIconAction>
        </>
      }
    />
  )
}
