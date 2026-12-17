// Forca fork: "Site theme" in the browser's ⋯ menu (fleet/plans/site-themes.md). It turns the theme
// on or off for the page's site: the way to theme a site that has no recipe made for it.
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu'
import { useReadingPrefs } from '../reading-prefs'
import { readingSiteKey } from '../reading-sites'
import { setSiteThemeOn, useSiteTheme } from './site-theme-state'

export function SiteThemeMenuItem({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const url = useAppStoreFields(['browserPagesByWorkspace'], (state) => {
    for (const pages of Object.values(state.browserPagesByWorkspace)) {
      const page = pages.find((candidate) => candidate.id === browserPageId)
      if (page) {
        return page.url
      }
    }
    return ''
  })
  const themesOn = useReadingPrefs((s) => s.themes)
  const theme = useSiteTheme(url)
  const host = readingSiteKey(url)
  if (!host || !themesOn) {
    return null
  }
  return (
    <DropdownMenuCheckboxItem
      data-site-theme-menu-item=""
      checked={theme !== null}
      onCheckedChange={(checked) => setSiteThemeOn(host, checked === true)}
    >
      {t('fleet.siteTheme.menuItem', 'Site theme')}
    </DropdownMenuCheckboxItem>
  )
}
