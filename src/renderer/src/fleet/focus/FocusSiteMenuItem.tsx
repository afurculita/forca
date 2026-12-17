// Forca fork: "Block during focus" and, on sites with calm rules, "Calm this site" in the browser's
// ⋯ menu (fleet/plans/focus-tools.md, steps 2 and 3). One click each.
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu'
import {
  focusLockedAt,
  focusSiteMatches,
  focusSiteOfUrl
} from '../../../../shared/fleet/focus/focus-sites'
import { useFocus } from './focus-store'
import { useFocusNow } from './use-focus-now'
import { useFocusSites } from './focus-sites-store'
import { calmSiteOfUrl } from '../../../../shared/fleet/focus/calm-rules'
import { setCalmSite, useCalmOn } from './calm-store'

export function FocusSiteMenuItem({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const url = useAppStoreFields(['browserPagesByWorkspace'], (state) => {
    for (const pages of Object.values(state.browserPagesByWorkspace)) {
      const page = pages.find((candidate) => candidate.id === browserPageId)
      if (page) {
        return page.loadError?.validatedUrl || page.url
      }
    }
    return ''
  })
  const rules = useFocusSites((s) => s.rules)
  const session = useFocus((s) => s.session)
  const now = useFocusNow()
  const site = focusSiteOfUrl(url)
  const calmSite = calmSiteOfUrl(url)
  const calmOn = useCalmOn(calmSite)
  if (!site) {
    return null
  }
  const rule = Object.values(rules).find((candidate) => focusSiteMatches(candidate.site, url))
  // While a locked session runs, rules can be added but not taken away.
  const locked = rule !== undefined && focusLockedAt(session, now)
  return (
    <>
      {calmSite ? (
        <DropdownMenuCheckboxItem
          data-forca-calm-menu-item=""
          checked={calmOn}
          onCheckedChange={(checked) => setCalmSite(calmSite.id, checked === true)}
        >
          {t('fleet.focus.calmMenuItem', 'Calm this site')}
        </DropdownMenuCheckboxItem>
      ) : null}
      <DropdownMenuCheckboxItem
        data-forca-focus-menu-item=""
        checked={rule !== undefined}
        disabled={locked}
        onCheckedChange={(checked) => {
          if (checked === true) {
            useFocusSites.getState().addRule(site, 'focus')
          } else if (rule) {
            useFocusSites.getState().removeRule(rule.id)
          }
        }}
      >
        {t('fleet.focus.menuItem', 'Block during focus')}
      </DropdownMenuCheckboxItem>
    </>
  )
}
