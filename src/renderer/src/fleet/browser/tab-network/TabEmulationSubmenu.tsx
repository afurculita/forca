import { SlidersHorizontal } from 'lucide-react'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { TAB_LOCALES, type TabEmulation } from '../../../../../shared/fleet/tab-emulation'
import { localeLabel, setTabEmulation } from './tab-emulation-labels'
import { useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-279): "Page toggles" in the page menu, next to Network: dark or light,
// reduced motion, high contrast and language for this one tab.

// Radix values are strings, so "not set" is a word, not null.
const UNSET = 'unset'

export function TabEmulationSubmenu({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element {
  const t = useTranslate()
  const emulation = useTabNetwork(browserPageId).emulation
  const change = (next: Partial<TabEmulation>): void =>
    void setTabEmulation(browserPageId, { ...emulation, ...next })
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-forca-tab-emulation-menu="">
        <SlidersHorizontal className="size-3.5" />
        {t('fleet.tabEmulation.menu', 'Page toggles')}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent data-browser-page-menu-id={browserPageId}>
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            {t('fleet.tabEmulation.scheme', 'Color scheme')}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={emulation.colorScheme ?? UNSET}
            onValueChange={(value) =>
              change({ colorScheme: value === 'light' || value === 'dark' ? value : null })
            }
          >
            <DropdownMenuRadioItem value={UNSET} data-forca-tab-scheme-option="unset">
              {t('fleet.tabEmulation.schemeSite', 'As the site is set')}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light" data-forca-tab-scheme-option="light">
              {t('fleet.tabEmulation.light', 'Light')}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark" data-forca-tab-scheme-option="dark">
              {t('fleet.tabEmulation.dark', 'Dark')}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={emulation.reducedMotion}
            data-forca-tab-reduced-motion=""
            onCheckedChange={(checked) => change({ reducedMotion: checked === true })}
          >
            {t('fleet.tabEmulation.reducedMotion', 'Reduce motion')}
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={emulation.forcedColors}
            data-forca-tab-forced-colors=""
            onCheckedChange={(checked) => change({ forcedColors: checked === true })}
          >
            {t('fleet.tabEmulation.forcedColors', 'High contrast (forced colors)')}
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            {t('fleet.tabEmulation.language', 'Language (reloads the page)')}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={emulation.locale ?? UNSET}
            onValueChange={(value) => change({ locale: value === UNSET ? null : value })}
          >
            <DropdownMenuRadioItem value={UNSET} data-forca-tab-locale-option="unset">
              {t('fleet.tabEmulation.languageApp', 'Same as the app')}
            </DropdownMenuRadioItem>
            {TAB_LOCALES.map((locale) => (
              <DropdownMenuRadioItem
                key={locale}
                value={locale}
                data-forca-tab-locale-option={locale}
              >
                <span className="truncate">{localeLabel(locale)}</span>
                <span className="ml-auto pl-3 text-xs text-muted-foreground">{locale}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
