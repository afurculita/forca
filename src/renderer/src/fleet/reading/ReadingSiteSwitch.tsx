// Forca fork: "Always for <site>" in the reading view's "Aa" menu (fleet/plans/reading-mode.md,
// rule 5 and step 3). It shows whether the site opens in the view by itself, and changes that. Off
// forgets the site and its "Show as" pick.
import { useTranslate } from '@/i18n/use-translate'
import { Switch } from '@/components/ui/switch'
import { forgetReadingSite, rememberReadingSite, useReadingSites } from './reading-site-memory'

export function ReadingSiteSwitch({
  site,
  onForget
}: {
  site: string
  /** The page's own "Show as" pick goes back to "Auto" with the site's. */
  onForget: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const on = useReadingSites((s) => s.sites[site]?.auto === true)
  const label = t('fleet.reading.alwaysFor', 'Always for {{site}}', { site })
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="min-w-0 truncate text-xs text-muted-foreground" title={label}>
        {label}
      </span>
      <Switch
        size="compact"
        data-reading-site-switch=""
        checked={on}
        onCheckedChange={(checked) => {
          if (checked) {
            rememberReadingSite(site)
            return
          }
          forgetReadingSite(site)
          onForget()
        }}
      />
    </label>
  )
}
