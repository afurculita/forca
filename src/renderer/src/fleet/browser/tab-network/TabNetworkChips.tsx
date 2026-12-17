import { Gauge, WifiOff } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { speedLabel } from './tab-network-labels'
import { setTabNetwork, useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-273): while a tab's network is slowed or offline, the address bar says so,
// in warning colours, so nobody forgets. A click puts the tab back to no limit.

// Shaped like the dev badge beside it, so the two read as one group.
const CHIP_CLASS =
  'flex shrink-0 items-center gap-1 rounded-full border border-status-warning-border bg-status-warning-background px-2 py-px text-[11px] text-status-warning-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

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
        <button
          type="button"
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
            <WifiOff className="size-3" />
          ) : (
            <Gauge className="size-3" />
          )}
          {label}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}
