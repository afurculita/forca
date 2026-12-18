import { ArrowRightLeft, Copy, FileSliders, FlaskConical, ListTree, ScrollText } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { copyDevServerAddress } from '../dev-badge/dev-badge-actions'
import { setServerLogView, useServerLogView } from '../server-log/server-log-state'
import { ScreenSizesMenuItem } from '../screen-sizes/ScreenSizesMenuItem'
import { AppRoutesSubmenu } from '../app-routes/AppRoutesSubmenu'
import { AppStatesSubmenu } from '../app-states/AppStatesSubmenu'
import { TwoUsersMenuItem } from '../app-states/TwoUsersDialog'
import { ResetSiteMenuItem } from '../app-states/ResetSiteDialog'
import { LighthouseMenuItem } from '../lighthouse/LighthouseDialog'
import { PhoneQrMenuItem } from '../phone-qr/PhoneQrDialog'
import { PublicLinkMenuItem } from '../public-link/PublicLinkMenuItem'
import { OpenInBrowserSubmenu } from '../other-browsers/OpenInBrowserSubmenu'
import { StableAddressCopyItems } from '../stable-hosts/StableAddressCopyItems'
import { PageCheckMenuItem } from '../page-check/PageCheckMenuItem'
import { openTabRequests } from '../tab-network/tab-requests-store'
import { openTabFakes } from '../tab-network/TabFakesDialog'
import { openTabApiRoutes } from '../tab-network/TabApiRoutesDialog'
import { openTabHeaders } from '../tab-network/TabHeadersDialog'
import type { DevServer } from './use-dev-server'
import { matchesQuery } from './dev-panel-search'
import type { DevToolId } from './dev-tools-model'
import { PinnableTile } from './PinnableTile'
import { PANEL_SECTION, TILE_GRID } from './dev-panel-styles'

// Forca fork (fleet/plans/dev-pill.md, step 2): the dev panel's tools, in three groups. Each tile
// is the menu item the old badge menu (or the page ⋯ menu) had, so names and dialogs stay the same.
// Right-click a tile to pin it to the pill's hover row (step 3).

/** `words`: what the search matches, in English, beside the tile's own name. */
type Tile = { id: DevToolId; words: string; node: React.ReactNode }

function Group({
  title,
  tiles,
  query
}: {
  title: string
  tiles: Tile[]
  query: string
}): React.JSX.Element | null {
  const shown = tiles.filter((tile) => matchesQuery(tile.words, query))
  if (shown.length === 0) {
    return null
  }
  return (
    <>
      <div className={PANEL_SECTION}>{title}</div>
      <div data-forca-tile-grid="" className={TILE_GRID}>
        {shown.map((tile) => (
          <PinnableTile key={tile.id} id={tile.id}>
            {tile.node}
          </PinnableTile>
        ))}
      </div>
    </>
  )
}

export function DevPanelTiles({
  url,
  browserTabId,
  browserPageId,
  worktreeId,
  server,
  port,
  query
}: {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
  server: DevServer
  port: WorkspacePort
  query: string
}): React.JSX.Element {
  const t = useTranslate()
  const logView = useServerLogView(browserTabId)
  const look: Tile[] = [
    {
      id: 'log',
      words: 'server log logs output terminal',
      node: (
        <DropdownMenuItem
          onSelect={() => setServerLogView(browserTabId, logView === 'open' ? null : 'open')}
        >
          <ScrollText />
          {logView === 'open'
            ? t('fleet.serverLog.hide', 'Hide server log')
            : t('fleet.serverLog.show', 'Show server log')}
        </DropdownMenuItem>
      )
    },
    {
      id: 'sizes',
      words: 'screen sizes widths responsive viewport mobile side by side',
      node: <ScreenSizesMenuItem browserPageId={browserPageId} />
    },
    {
      id: 'routes',
      words: 'routes go to route pages paths navigate',
      node: (
        <AppRoutesSubmenu
          url={url}
          browserPageId={browserPageId}
          folder={server.info?.launchCwd ?? (port.kind === 'workspace' ? port.owner.path : null)}
        />
      )
    },
    {
      id: 'requests',
      words: 'requests network curl replay',
      node: (
        <DropdownMenuItem
          data-forca-panel-tile="requests"
          onSelect={() => openTabRequests(browserPageId)}
        >
          <ListTree />
          {t('fleet.tabNetwork.requests', 'Requests…')}
        </DropdownMenuItem>
      )
    }
  ]
  const change: Tile[] = [
    {
      id: 'fakes',
      words: 'fake reply responses mock',
      node: (
        <DropdownMenuItem
          data-forca-panel-tile="fakes"
          onSelect={() => openTabFakes(browserPageId)}
        >
          <FlaskConical />
          {t('fleet.tabNetwork.addFakes', 'Fake responses…')}
        </DropdownMenuItem>
      )
    },
    {
      id: 'api',
      words: 'switch api routes backend proxy',
      node: (
        <DropdownMenuItem
          data-forca-panel-tile="api"
          onSelect={() => openTabApiRoutes(browserPageId)}
        >
          <ArrowRightLeft />
          {t('fleet.tabNetwork.addRoutes', 'Switch API…')}
        </DropdownMenuItem>
      )
    },
    {
      id: 'states',
      words: 'app states save restore cookies storage login',
      node: <AppStatesSubmenu url={url} browserPageId={browserPageId} />
    },
    {
      id: 'two-users',
      words: 'two users side by side login session',
      node: <TwoUsersMenuItem worktreeId={worktreeId} browserTabId={browserTabId} url={url} />
    },
    {
      id: 'reset',
      words: 'reset site clear cookies storage cache',
      node: <ResetSiteMenuItem browserPageId={browserPageId} url={url} />
    },
    {
      id: 'lighthouse',
      words: 'lighthouse performance score audit speed',
      node: <LighthouseMenuItem browserPageId={browserPageId} worktreeId={worktreeId} url={url} />
    },
    {
      id: 'headers',
      words: 'extra headers request auth',
      node: (
        <DropdownMenuItem
          data-forca-panel-tile="headers"
          onSelect={() => openTabHeaders(browserPageId)}
        >
          <FileSliders />
          {t('fleet.tabNetwork.addHeaders', 'Extra headers…')}
        </DropdownMenuItem>
      )
    }
  ]
  const share: Tile[] = [
    {
      id: 'phone',
      words: 'phone qr mobile device',
      node: (
        <PhoneQrMenuItem
          browserPageId={browserPageId}
          url={url}
          port={port}
          ports={server.ports}
          kind={server.kind}
        />
      )
    },
    {
      id: 'public',
      words: 'public link share tunnel internet',
      node: <PublicLinkMenuItem browserPageId={browserPageId} port={port} />
    },
    {
      id: 'open-in',
      words: 'open in other browser safari chrome firefox',
      node: <OpenInBrowserSubmenu browserPageId={browserPageId} />
    },
    {
      id: 'copy',
      words: 'copy address url link',
      node: (
        <DropdownMenuItem onSelect={() => copyDevServerAddress(port)}>
          <Copy />
          {t('fleet.devBadge.copy', 'Copy address')}
        </DropdownMenuItem>
      )
    },
    {
      id: 'stable',
      words: 'copy stable https address url link',
      node:
        port.kind === 'workspace' ? (
          <StableAddressCopyItems worktreeId={port.owner.worktreeId} pageUrl={url} />
        ) : null
    }
  ]
  const check = matchesQuery('check page after agent edits', query)
  const none =
    !check && ![...look, ...change, ...share].some((tile) => matchesQuery(tile.words, query))
  return (
    <>
      {none ? (
        <div className="px-1 py-3 text-center text-[12px] text-muted-foreground">
          {t('fleet.devPanel.noMatch', 'No dev tool matches “{{query}}”', { query: query.trim() })}
        </div>
      ) : null}
      <Group title={t('fleet.devPanel.look', 'Look & debug')} tiles={look} query={query} />
      <Group title={t('fleet.devPanel.change', 'Change & test')} tiles={change} query={query} />
      <Group title={t('fleet.devPanel.share', 'Share')} tiles={share} query={query} />
      {check ? (
        <div className="mt-1">
          <PageCheckMenuItem />
        </div>
      ) : null}
    </>
  )
}
