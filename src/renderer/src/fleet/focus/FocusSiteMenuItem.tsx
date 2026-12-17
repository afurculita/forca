// Forca fork: "Block during focus" in the browser's ⋯ menu (fleet/plans/focus-tools.md, step 2).
// It adds or removes a focus-time rule for the page's site in one click.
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
  if (!site) {
    return null
  }
  const rule = Object.values(rules).find((candidate) => focusSiteMatches(candidate.site, url))
  // While a locked session runs, rules can be added but not taken away.
  const locked = rule !== undefined && focusLockedAt(session, now)
  return (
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
  )
}
