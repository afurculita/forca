import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { TAB_NETWORK_SPEEDS, isTabNetworkSpeed } from '../../../../../shared/fleet/tab-network'
import { speedLabel } from './tab-network-labels'
import { setTabNetwork, useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-273): the tab's network speeds, in the page menu's Network submenu and in the
// dev pill's speed token (fleet/plans/dev-pill.md).

// Radix values are strings, so "no limit" is a word, not null.
const NO_LIMIT_VALUE = 'none'

export function TabSpeedItems({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const speed = useTabNetwork(browserPageId).speed
  return (
    <DropdownMenuRadioGroup
      value={speed ?? NO_LIMIT_VALUE}
      onValueChange={(value) =>
        void setTabNetwork(browserPageId, { speed: isTabNetworkSpeed(value) ? value : null })
      }
    >
      <DropdownMenuRadioItem value={NO_LIMIT_VALUE} data-forca-tab-speed-option="none">
        {speedLabel(t, null)}
      </DropdownMenuRadioItem>
      <DropdownMenuSeparator />
      {TAB_NETWORK_SPEEDS.map((option) => (
        <DropdownMenuRadioItem key={option} value={option} data-forca-tab-speed-option={option}>
          {speedLabel(t, option)}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
}
