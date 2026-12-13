import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { FleetIconAction, FOCUS_RING } from './new-tab-ui'
import {
  DEFAULT_NEW_TAB_CONFIG,
  isShown,
  moveSection,
  setShown,
  TILE_COUNTS,
  useFleetNewTabConfig,
  type FleetNewTabPart,
  type FleetNewTabSectionId
} from './new-tab-config'

const INNER_PART: Record<FleetNewTabSectionId, FleetNewTabPart | null> = {
  workspace: 'agentLinks',
  pins: 'projectLinks',
  tabs: 'closed',
  suggested: null
}

export function partLabel(part: FleetNewTabPart, isFolder: boolean, t: Translate): string {
  switch (part) {
    case 'workspace':
      return isFolder
        ? t('fleet.browserNewTab.thisFolder', 'This folder')
        : t('fleet.browserNewTab.thisWorkspace', 'This workspace')
    case 'pins':
      return t('fleet.browserNewTab.pinned', 'Pinned')
    case 'tabs':
      return t('fleet.browserNewTab.otherWorkspaces', 'Open in other workspaces')
    case 'suggested':
      return t('fleet.browserNewTab.suggested', 'Suggested')
    case 'agentLinks':
      return t('fleet.browserNewTab.agentLinksShort', 'Links from agents')
    case 'projectLinks':
      return t('fleet.browserNewTab.projectLinks', 'Project links')
    case 'closed':
      return t('fleet.browserNewTab.recentlyClosed', 'Recently closed')
  }
}

/** The gear: show, hide and reorder sections, and pick how many Suggested tiles show. */
export function CustomizePanel({
  isFolder,
  hasRemote
}: {
  isFolder: boolean
  hasRemote: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('fleet.browserNewTab.customize', 'Customize New Tab')
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={title}
          title={title}
          className={cn(
            'grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground data-[state=open]:bg-accent',
            FOCUS_RING
          )}
        >
          <SlidersHorizontal className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <CustomizeRows isFolder={isFolder} hasRemote={hasRemote} />
      </PopoverContent>
    </Popover>
  )
}

function CustomizeRows({
  isFolder,
  hasRemote
}: {
  isFolder: boolean
  hasRemote: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const config = useFleetNewTabConfig((s) => s.config)
  const update = useFleetNewTabConfig((s) => s.update)
  const title = t('fleet.browserNewTab.customize', 'Customize New Tab')
  const toggle = (part: FleetNewTabPart, disabled = false, note?: string): React.ReactNode => (
    <label className={cn('flex min-w-0 flex-1 items-center gap-2', disabled && 'opacity-50')}>
      <Checkbox
        checked={isShown(config, part) && !note}
        disabled={disabled || Boolean(note)}
        onCheckedChange={(value) => update((c) => setShown(c, part, value === true))}
      />
      <span className="truncate">{partLabel(part, isFolder, t)}</span>
      {note ? <span className="truncate text-2xs text-muted-foreground">· {note}</span> : null}
    </label>
  )
  return (
    <div className="p-1.5 text-sm">
      <div className="flex items-center justify-between py-1 pr-1 pl-2">
        <span className="font-semibold">{title}</span>
        <Button size="xs" variant="ghost" onClick={() => update(() => DEFAULT_NEW_TAB_CONFIG)}>
          {t('fleet.browserNewTab.reset', 'Reset')}
        </Button>
      </div>
      {config.order.map((id, index) => {
        const inner = INNER_PART[id]
        const label = partLabel(id, isFolder, t)
        return (
          <div key={id}>
            <div className="flex min-h-8 items-center gap-2 py-0.5 pr-1 pl-2">
              {toggle(id)}
              <FleetIconAction
                label={t('fleet.browserNewTab.moveUp', 'Move {{name}} up', { name: label })}
                onClick={() => update((c) => moveSection(c, id, -1))}
                className={cn('size-6', index === 0 && 'invisible')}
              >
                <ChevronUp className="size-3.5" />
              </FleetIconAction>
              <FleetIconAction
                label={t('fleet.browserNewTab.moveDown', 'Move {{name}} down', { name: label })}
                onClick={() => update((c) => moveSection(c, id, 1))}
                className={cn('size-6', index === config.order.length - 1 && 'invisible')}
              >
                <ChevronDown className="size-3.5" />
              </FleetIconAction>
            </div>
            {inner ? (
              <div className="flex min-h-7 items-center py-0.5 pr-1 pl-8 text-muted-foreground">
                {toggle(
                  inner,
                  !isShown(config, id),
                  inner === 'projectLinks' && !hasRemote
                    ? t('fleet.browserNewTab.noRemote', 'no git remote here')
                    : undefined
                )}
              </div>
            ) : null}
          </div>
        )
      })}
      <div className="my-1 h-px bg-border" />
      <div className="flex items-center justify-between gap-2 py-1 pr-1 pl-2">
        <span>{t('fleet.browserNewTab.tileCount', 'Suggested tiles')}</span>
        <div
          role="group"
          aria-label={t('fleet.browserNewTab.tileCount', 'Suggested tiles')}
          className="inline-flex overflow-hidden rounded-md border border-border"
        >
          {TILE_COUNTS.map((count) => (
            <button
              key={count}
              type="button"
              aria-pressed={config.tiles === count}
              onClick={() => update((c) => ({ ...c, tiles: count }))}
              className={cn(
                'px-2.5 py-0.5 text-xs text-muted-foreground aria-pressed:bg-foreground aria-pressed:text-background',
                FOCUS_RING
              )}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
      <p className="px-2 pt-1 pb-1.5 text-2xs text-muted-foreground">
        {t('fleet.browserNewTab.savedForAll', 'Saved for all projects.')}
      </p>
    </div>
  )
}
