// Forca fork (FOR-425): a link button beside a Settings section's title, shown on hover or focus.
import { Link } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { copyForcaLink } from './tab-link'
import { settingsSectionLink } from './settings-link'

export function SettingsSectionLinkButton({
  sectionId
}: {
  sectionId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const url = settingsSectionLink(sectionId)
  if (!url) {
    return null
  }
  const label = t('fleet.forcaUrl.copySectionLink', 'Copy link to this section')
  return (
    <button
      type="button"
      data-forca-settings-link={sectionId}
      aria-label={label}
      title={label}
      className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 group-hover/settings-heading:opacity-100"
      onClick={(event) => {
        // Why: the title itself may have a click action; the link button must not trigger it.
        event.stopPropagation()
        void copyForcaLink(url)
      }}
    >
      <Link className="size-3.5" />
    </button>
  )
}
