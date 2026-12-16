// Forca fork (LOCAL-258, LOCAL-259): the "Copy stable address" items in the dev badge, the stopped
// badge and a workspace's right-click menu. The https one says that only Forca trusts it, since
// any other browser shows a certificate warning there.
import { Link, LockKeyhole } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { copyStableAddress } from './stable-host-actions'

export function StableAddressCopyItems({
  worktreeId,
  pageUrl,
  disabled
}: {
  worktreeId: string
  pageUrl?: string | null
  disabled?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <DropdownMenuItem
        onSelect={() => void copyStableAddress(worktreeId, pageUrl)}
        disabled={disabled}
      >
        <Link />
        {t('fleet.stableHost.copy', 'Copy stable address')}
      </DropdownMenuItem>
      <DropdownMenuItem
        data-forca-copy-https-address
        onSelect={() => void copyStableAddress(worktreeId, pageUrl, 'https')}
        disabled={disabled}
      >
        <LockKeyhole />
        <span className="flex flex-col">
          <span>{t('fleet.stableHost.copyHttps', 'Copy https address')}</span>
          <span className="text-xs text-muted-foreground">
            {t('fleet.stableHost.httpsHint', 'Trusted only inside Forca')}
          </span>
        </span>
      </DropdownMenuItem>
    </>
  )
}
