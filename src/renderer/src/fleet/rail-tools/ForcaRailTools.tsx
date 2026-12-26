// Forca fork: Search, the Agent Dashboard and Bots live on the app rail, so the sidebar opens
// straight on the project on screen (its name, its status line and the Start box).
import React, { useState } from 'react'
import { Bot, LayoutDashboard, Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useBotsEnabled } from '@/lib/bot-catalog'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { WorktreeJumpPalette } from '@/components/worktree-jump/worktree-jump-palette-preload'
import { shouldShowAgentDashboardButton } from '@/components/sidebar/chrome/SidebarNav'
import { resolveAgentDashboardMode } from '@/components/dashboard/settings/agent-dashboard-open-mode'
import { useAgentBucketCounts } from '@/components/dashboard/bucket-counts/useAgentBucketCounts'
import { resolveLeftSidebarStyleVariables } from '@/app-shell/appearance/left-sidebar-appearance'
import {
  APP_RAIL_ICON_SIZE,
  APP_RAIL_ICON_STROKE_WIDTH,
  AppRailButton,
  RailItem,
  type AppRailItemId
} from '@/components/app-rail/AppRailButton'

const RailBotsSection = lazyWithPreload(() =>
  import('@/components/bots/sidebar/SidebarBotsSection').then((module) => ({
    default: module.SidebarBotsSection
  }))
)

/** Which of the three show; AppRail counts them as fixed slots. */
export function useForcaRailToolIds(): AppRailItemId[] {
  const botsEnabled = useBotsEnabled()
  const dashboard = useAppStoreKey('settings', (settings) =>
    shouldShowAgentDashboardButton(settings)
  )
  return [
    'forcaSearch',
    ...(dashboard ? (['forcaDashboard'] as const) : []),
    ...(botsEnabled ? (['forcaBots'] as const) : [])
  ]
}

function SearchRailButton({ tabStop }: { tabStop: boolean }): React.JSX.Element {
  const t = useTranslate()
  const combos = useShortcutKeyComboDetails('worktree.palette')
  const label = t('fleet.railTools.search', 'Search everything')
  return (
    <RailItem
      tooltip={
        <>
          {label}
          {combos.slice(0, 1).map((combo) => (
            <ShortcutKeyCombo
              key={combo.keys.join('-')}
              keys={combo.keys}
              doubleTap={combo.doubleTap}
              className="inline-flex gap-0.5"
            />
          ))}
        </>
      }
    >
      <AppRailButton
        itemId="forcaSearch"
        data-testid="forca-rail-search"
        icon={
          <Search size={APP_RAIL_ICON_SIZE} strokeWidth={APP_RAIL_ICON_STROKE_WIDTH} aria-hidden />
        }
        label={label}
        tabStop={tabStop}
        onPointerEnter={WorktreeJumpPalette.preload}
        onFocus={WorktreeJumpPalette.preload}
        onClick={() => appStoreActions.openModal('worktree-palette')}
      />
    </RailItem>
  )
}

function DashboardRailButton({ tabStop }: { tabStop: boolean }): React.JSX.Element {
  const t = useTranslate()
  const counts = useAgentBucketCounts()
  const openAsPopout = useAppStoreKey(
    'settings',
    (settings) => resolveAgentDashboardMode(settings) === 'popout'
  )
  const drawerOpen = useAppStoreKey('agentDashboardDrawerOpen')
  const label = t('dashboard.sidebar.dashboardLabel', 'Agent Dashboard')
  const parts = [
    counts.attention > 0
      ? t('fleet.railTools.needYou', '{{count}} need you', { count: counts.attention })
      : null,
    counts.working > 0
      ? t('fleet.railTools.working', '{{count}} working', { count: counts.working })
      : null
  ].filter((part): part is string => part !== null)
  return (
    <RailItem
      tooltip={
        <>
          {label}
          {parts.length > 0 ? <span className="opacity-70">· {parts.join(' · ')}</span> : null}
        </>
      }
    >
      <AppRailButton
        itemId="forcaDashboard"
        data-testid="forca-rail-dashboard"
        className="relative"
        icon={
          <>
            <LayoutDashboard
              size={APP_RAIL_ICON_SIZE}
              strokeWidth={APP_RAIL_ICON_STROKE_WIDTH}
              aria-hidden
            />
            {counts.attention > 0 ? (
              <span
                aria-hidden
                className="absolute -top-0.5 -right-0.5 min-w-3.5 rounded-full bg-agent-question px-0.5 text-center text-[9px] leading-3.5 font-semibold text-background tabular-nums"
              >
                {counts.attention > 99 ? '99+' : counts.attention}
              </span>
            ) : null}
          </>
        }
        label={parts.length > 0 ? `${label}, ${parts.join(', ')}` : label}
        pressed={!openAsPopout && drawerOpen}
        tabStop={tabStop}
        onClick={() => {
          if (openAsPopout) {
            void window.api.dashboard.openPopout()
          } else {
            appStoreActions.setAgentDashboardDrawerOpen(!drawerOpen)
          }
        }}
      />
    </RailItem>
  )
}

function BotsRailButton({ tabStop }: { tabStop: boolean }): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const settings = useAppStoreKey('settings')
  const style = React.useMemo(() => resolveLeftSidebarStyleVariables(settings), [settings])
  const label = t('fleet.railTools.bots', 'Bots')
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <AppRailButton
              itemId="forcaBots"
              data-testid="forca-rail-bots"
              icon={
                <Bot
                  size={APP_RAIL_ICON_SIZE}
                  strokeWidth={APP_RAIL_ICON_STROKE_WIDTH}
                  aria-hidden
                />
              }
              label={label}
              tabStop={tabStop}
              onPointerEnter={RailBotsSection.preload}
              onFocus={RailBotsSection.preload}
            />
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={6}>
          {label}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={8}
        data-testid="forca-rail-bots-panel"
        className="w-72"
      >
        <div
          className="worktree-sidebar-scrollbar -m-1 max-h-[min(70vh,560px)] overflow-y-auto rounded-md bg-worktree-sidebar"
          style={style}
        >
          <RailBotsSection.WithFallback fallback={null} onOpenBot={() => setOpen(false)} />
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** The three rail buttons, in the rail's top group under Workspaces. */
export function ForcaRailTools({
  ids,
  tabStopItem
}: {
  ids: readonly AppRailItemId[]
  tabStopItem: AppRailItemId
}): React.JSX.Element {
  return (
    <>
      {ids.includes('forcaSearch') ? (
        <SearchRailButton tabStop={tabStopItem === 'forcaSearch'} />
      ) : null}
      {ids.includes('forcaDashboard') ? (
        <DashboardRailButton tabStop={tabStopItem === 'forcaDashboard'} />
      ) : null}
      {ids.includes('forcaBots') ? <BotsRailButton tabStop={tabStopItem === 'forcaBots'} /> : null}
    </>
  )
}
