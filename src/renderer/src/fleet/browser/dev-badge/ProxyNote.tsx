import { useTranslate } from '@/i18n/use-translate'
import type { FleetProxyRoute } from '../../../../../shared/fleet/dev-server'
import { localPageAddress } from '../../../../../shared/fleet/local-pages'

/**
 * Forca fork (LOCAL-255): in the dev badge's menu, names the local reverse proxy (nginx, Caddy)
 * that takes the page's port and forwards it to the app server, and the config file that says so.
 */
export function ProxyNote({ via, url }: { via: FleetProxyRoute; url: string }): React.JSX.Element {
  const t = useTranslate()
  const pagePort = localPageAddress(url)?.port ?? null
  return (
    <span
      data-forca-dev-badge-proxy=""
      className="mt-0.5 block truncate font-normal text-muted-foreground"
      title={via.file}
    >
      {pagePort === null
        ? t('fleet.devBadge.throughProxy', 'Through {{proxy}} ({{file}})', {
            proxy: via.proxy,
            file: via.file
          })
        : t('fleet.devBadge.throughProxyPort', 'Through {{proxy}} on :{{port}} ({{file}})', {
            proxy: via.proxy,
            port: pagePort,
            file: via.file
          })}
    </span>
  )
}
