import { Globe } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { copyAddress } from '../new-tab/new-tab-open'
import { usePublicLinks } from './public-link-store'

// Forca fork (LOCAL-282): "Share public link…" in the dev pill's menu. While a tunnel is up, the
// pill shows a Public token (dev-pill/use-pill-tokens.tsx).

export function stopPublicLink(port: number): void {
  void window.api.fleet?.devServer.publicLink.stop(port)
}

export function PublicLinkMenuItem({
  browserPageId,
  port
}: {
  browserPageId: string
  port: WorkspacePort
}): React.JSX.Element {
  const t = useTranslate()
  const ask = usePublicLinks((state) => state.ask)
  const url = usePublicLinks((state) => state.links[port.port]?.url ?? null)
  if (url) {
    return (
      <DropdownMenuItem data-forca-public-link="" onSelect={() => copyAddress(url)}>
        <Globe />
        {t('fleet.publicLink.copyMenu', 'Copy public link')}
      </DropdownMenuItem>
    )
  }
  return (
    <DropdownMenuItem
      data-forca-public-link=""
      onSelect={() =>
        ask({
          browserPageId,
          port: port.port,
          protocol: port.protocol === 'https' ? 'https' : 'http'
        })
      }
    >
      <Globe />
      {t('fleet.publicLink.menu', 'Share public link…')}
    </DropdownMenuItem>
  )
}
