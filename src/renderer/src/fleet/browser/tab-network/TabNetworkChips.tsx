import { Gauge, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { speedLabel } from './tab-network-labels'
import { setTabNetwork, useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-273): while a tab's network is slowed or offline, the address bar says so,
// in warning colours, so nobody forgets. A click puts the tab back to no limit.

const CHIP_CLASS =
  'border-status-warning-border bg-status-warning-background text-status-warning-text hover:bg-status-warning-background hover:text-status-warning-text'

export function TabNetworkChips({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  if (!settings.speed) {
    return null
  }
  const label = speedLabel(t, settings.speed)
  const tooltip = t(
    'fleet.tabNetwork.chip.speed',
    'This tab’s network is set to {{value}}. Click for no limit.',
    {
      value: label
    }
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="xs"
          data-forca-tab-speed={settings.speed}
          className={CHIP_CLASS}
          aria-label={tooltip}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation()
            void setTabNetwork(browserPageId, { speed: null })
          }}
        >
          {settings.speed === 'offline' ? (
            <WifiOff className="size-3.5" />
          ) : (
            <Gauge className="size-3.5" />
          )}
          {label}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}
