import { useEffect, useMemo, useState } from 'react'
import { History, Route } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  isDynamicRoute,
  routeTemplate,
  type FleetAppRoutes
} from '../../../../../shared/fleet/app-routes'
import { routeAddress, tabHistoryRows, visitedPaths } from './app-routes-model'
import { openInPage, useRoutePrompt } from './app-routes-store'

type Props = {
  url: string
  browserPageId: string
  /** The app's folder: where its dev server runs, else its workspace. Null when unknown. */
  folder: string | null
}

function go(props: Props, path: string): void {
  const address = routeAddress(props.url, path)
  if (address) {
    openInPage(props.browserPageId, address)
  }
}

/** Read when the submenu opens, so a closed menu costs nothing. */
function RouteList(props: Props): React.JSX.Element {
  const t = useTranslate()
  const { folder } = props
  const [read, setRead] = useState<{ key: string; routes: FleetAppRoutes } | null>(null)
  const key = `${folder ?? ''}\0${props.browserPageId}`
  useEffect(() => {
    const api = window.api.fleet?.devServer
    if (!api) {
      return
    }
    let cancelled = false
    void api
      .appRoutes(folder, props.browserPageId)
      .catch((): FleetAppRoutes => ({ framework: null, routes: [], tabHistory: [] }))
      .then((routes) => {
        if (!cancelled) {
          setRead({ key, routes })
        }
      })
    return () => {
      cancelled = true
    }
  }, [folder, props.browserPageId, key])
  const result = read && read.key === key ? read.routes : null
  const routes = result?.routes ?? null
  const loading = result === null
  const history = useAppStoreKey('browserUrlHistory')
  const visited = useMemo(
    () =>
      visitedPaths(
        [...tabHistoryRows(result?.tabHistory ?? []), ...history],
        props.url,
        new Set((routes ?? []).map((route) => routeTemplate(route.segments)))
      ),
    [history, props.url, result, routes]
  )
  return (
    <>
      {loading ? (
        <DropdownMenuItem disabled>
          {t('fleet.appRoutes.reading', 'Reading routes…')}
        </DropdownMenuItem>
      ) : null}
      {(routes ?? []).map((route) => {
        const template = routeTemplate(route.segments)
        const dynamic = isDynamicRoute(route.segments)
        return (
          <DropdownMenuItem
            key={template}
            data-forca-app-route={template}
            title={route.file}
            onSelect={() =>
              dynamic
                ? useRoutePrompt.getState().ask({
                    browserPageId: props.browserPageId,
                    pageUrl: props.url,
                    route
                  })
                : go(props, template)
            }
          >
            <span className="truncate font-mono text-[12px]">
              {template}
              {dynamic ? '…' : ''}
            </span>
          </DropdownMenuItem>
        )
      })}
      {!loading && routes?.length === 0 && visited.length === 0 ? (
        <DropdownMenuItem disabled>
          {t('fleet.appRoutes.none', 'No routes found in the app’s files')}
        </DropdownMenuItem>
      ) : null}
      {visited.length > 0 ? (
        <>
          {routes && routes.length > 0 ? <DropdownMenuSeparator /> : null}
          <DropdownMenuLabel>
            {t('fleet.appRoutes.visited', 'Visited on this server')}
          </DropdownMenuLabel>
          {visited.map((entry) => (
            <DropdownMenuItem
              key={entry.path}
              data-forca-visited-route={entry.path}
              title={entry.title || entry.path}
              onSelect={() => go(props, entry.path)}
            >
              <History />
              <span className="truncate font-mono text-[12px]">{entry.path}</span>
            </DropdownMenuItem>
          ))}
        </>
      ) : null}
    </>
  )
}

/**
 * Forca fork (LOCAL-269): the dev badge's "Go to route" submenu: the app's routes read from its
 * framework's route folders, and the paths visited on this server. A route with values
 * (`/posts/[id]`) asks for them first (AppRouteDialog).
 */
export function AppRoutesSubmenu(props: Props): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-forca-app-routes="">
        <Route />
        {t('fleet.appRoutes.menu', 'Go to route')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-64">
        <div className="scrollbar-sleek max-h-80 overflow-y-auto">
          <RouteList {...props} />
        </div>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
