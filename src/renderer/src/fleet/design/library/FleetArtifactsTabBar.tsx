import { RAIL_PAGE_GUTTER_X } from '@/components/rail-page/RailPage'
import { RailPageViews, type RailPageViewItem } from '@/components/rail-page/RailPageToolbar'
import type { FleetArtifactsTab, FleetArtifactsTabState } from './artifacts-home-tab'

const TAB_ITEMS: readonly RailPageViewItem<FleetArtifactsTab>[] = [
  { value: 'all', label: 'All' },
  { value: 'designs', label: 'Designs' },
  // Why no tooltip: its trigger's data-state would replace the item's "on" state and hide the underline.
  { value: 'shared', label: 'Shared' }
]

/**
 * The All / Designs / Shared band under the Artifacts header, with the active tab's tools at the end.
 * Styled like RailPageToolbar but not one: on Shared, upstream's own toolbar stays the page's only toolbar band.
 */
export function FleetArtifactsTabBar({
  tabs,
  end
}: {
  tabs: FleetArtifactsTabState
  end?: React.ReactNode
}): React.JSX.Element {
  return (
    <div
      data-fleet-artifacts-tab-bar=""
      className={`relative flex h-10.5 shrink-0 items-stretch justify-between gap-3 border-b border-border ${RAIL_PAGE_GUTTER_X}`}
    >
      <div className="scrollbar-none flex min-w-0 flex-1 items-stretch overflow-x-auto">
        <RailPageViews
          label="Artifacts"
          items={TAB_ITEMS}
          value={tabs.tab}
          onValueChange={tabs.setTab}
          groupProps={{ 'data-fleet-artifacts-tabs': '' }}
        />
      </div>
      {end ? <div className="flex shrink-0 items-center gap-1.5">{end}</div> : null}
    </div>
  )
}
