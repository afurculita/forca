import {
  ChevronDown,
  DatabaseZap,
  Gauge,
  Languages,
  Moon,
  Wind,
  type LucideIcon
} from 'lucide-react'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { speedLabel } from '../tab-network/tab-network-labels'
import { setTabNetwork, useTabNetwork } from '../tab-network/tab-network-store'
import { setTabEmulation } from '../tab-network/tab-emulation-labels'
import { TabSpeedItems } from '../tab-network/TabSpeedItems'
import { TabEmulationItems } from '../tab-network/TabEmulationItems'
import { SWITCH_CHIP, SWITCH_ON } from './dev-panel-styles'

// Forca fork (fleet/plans/dev-pill.md, step 2): the dev panel's quick switches for this tab:
// network speed, dark, less motion, no cache and language. A switch that is on shows amber, like
// its token on the pill.

function Switch({
  id,
  on,
  Icon,
  label,
  onChange
}: {
  id: string
  on: boolean
  Icon: LucideIcon
  label: string
  onChange: (on: boolean) => void
}): React.JSX.Element {
  return (
    <DropdownMenuCheckboxItem
      data-forca-panel-switch={id}
      checked={on}
      className={cn(SWITCH_CHIP, on && SWITCH_ON)}
      // The panel stays open, so the switch is seen to change.
      onSelect={(event) => event.preventDefault()}
      onCheckedChange={(checked) => onChange(checked === true)}
    >
      <Icon />
      {label}
    </DropdownMenuCheckboxItem>
  )
}

function Picker({
  id,
  on,
  Icon,
  label,
  children
}: {
  id: string
  on: boolean
  Icon: LucideIcon
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        hideChevron
        data-forca-panel-switch={id}
        className={cn(SWITCH_CHIP, on && SWITCH_ON)}
      >
        <Icon />
        {label}
        <ChevronDown className="size-3! opacity-60" />
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent>{children}</DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}

export function DevPanelSwitches({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  const emulation = settings.emulation
  return (
    <div className="flex flex-wrap gap-1 pb-1" data-forca-dev-switches="">
      <Picker
        id="speed"
        on={settings.speed !== null}
        Icon={Gauge}
        label={
          settings.speed ? speedLabel(t, settings.speed) : t('fleet.tabNetwork.menu', 'Network')
        }
      >
        <TabSpeedItems browserPageId={browserPageId} />
      </Picker>
      <Switch
        id="dark"
        on={emulation.colorScheme === 'dark'}
        Icon={Moon}
        label={t('fleet.tabEmulation.dark', 'Dark')}
        onChange={(on) =>
          void setTabEmulation(browserPageId, { ...emulation, colorScheme: on ? 'dark' : null })
        }
      />
      <Switch
        id="motion"
        on={emulation.reducedMotion}
        Icon={Wind}
        label={t('fleet.devPanel.lessMotion', 'Less motion')}
        onChange={(on) => void setTabEmulation(browserPageId, { ...emulation, reducedMotion: on })}
      />
      <Switch
        id="cache"
        on={settings.disableCache}
        Icon={DatabaseZap}
        label={t('fleet.devPanel.noCache', 'No cache')}
        onChange={(on) => void setTabNetwork(browserPageId, { disableCache: on })}
      />
      <Picker
        id="language"
        on={emulation.locale !== null}
        Icon={Languages}
        label={emulation.locale ?? t('fleet.devPanel.language', 'Language')}
      >
        <TabEmulationItems browserPageId={browserPageId} />
      </Picker>
    </div>
  )
}
