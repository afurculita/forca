import { DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { usePageCheckSetting } from './page-check-setting'

/**
 * Forca fork (LOCAL-268): the dev badge's switch for reloading and checking the local page after
 * an agent's turn that changed files. One switch for all workspaces.
 */
export function PageCheckMenuItem(): React.JSX.Element {
  const t = useTranslate()
  const enabled = usePageCheckSetting((state) => state.enabled)
  return (
    <DropdownMenuCheckboxItem
      data-forca-page-check-toggle={enabled ? 'on' : 'off'}
      checked={enabled}
      // The menu stays open, so the tick is seen to change.
      onSelect={(event) => event.preventDefault()}
      onCheckedChange={(on) => usePageCheckSetting.getState().setEnabled(on === true)}
    >
      {t('fleet.pageCheck.toggle', 'Check page after agent edits')}
    </DropdownMenuCheckboxItem>
  )
}
