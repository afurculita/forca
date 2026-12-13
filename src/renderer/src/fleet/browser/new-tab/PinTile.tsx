import { useState } from 'react'
import { ArrowLeft, ArrowRight, Columns2, Globe, MoreHorizontal, Pencil, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { FleetLetterBadge, FOCUS_RING } from './new-tab-ui'
import type { FleetPin } from './pins-model'

export type PinTileActions = {
  open: () => void
  openInSplit: () => void
  edit: () => void
  toggleEverywhere: () => void
  shift: (delta: -1 | 1) => void
  unpin: () => void
}

/** A compact shortcut: icon and name, with a ⋯ menu (also on right-click). */
export function PinTile({
  pin,
  faviconUrl,
  canMoveLeft,
  canMoveRight,
  dragProps,
  actions
}: {
  pin: FleetPin
  faviconUrl: string | null
  canMoveLeft: boolean
  canMoveRight: boolean
  dragProps: React.HTMLAttributes<HTMLDivElement>
  actions: PinTileActions
}): React.JSX.Element {
  const t = useTranslate()
  const [menuOpen, setMenuOpen] = useState(false)
  const everywhere = pin.scope === null
  const globe = everywhere ? (
    <span className="absolute -right-1.5 -bottom-1.5 grid size-3.5 place-items-center rounded-full bg-background text-foreground">
      <Globe className="size-2.5" />
    </span>
  ) : null
  return (
    <div
      {...dragProps}
      onContextMenu={(event) => {
        event.preventDefault()
        setMenuOpen(true)
      }}
      className="group/pin relative min-w-0 rounded-[10px] focus-within:bg-accent hover:bg-accent"
    >
      <button
        type="button"
        title={pin.url}
        onClick={actions.open}
        className={cn(
          'flex w-full min-w-0 items-center gap-2.5 rounded-[10px] py-2 pr-8 pl-2.5 text-left text-sm',
          FOCUS_RING
        )}
      >
        {faviconUrl ? (
          <span className="relative shrink-0">
            <BrowserFavicon faviconUrl={faviconUrl} className="size-5" />
            {globe}
          </span>
        ) : (
          <FleetLetterBadge name={pin.name}>{globe}</FleetLetterBadge>
        )}
        <span className="truncate">{pin.name}</span>
        {everywhere ? (
          <span className="sr-only">
            {t('fleet.browserNewTab.everywhereHint', '(shown in every project)')}
          </span>
        ) : null}
      </button>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t('fleet.browserNewTab.pinOptions', 'Options for {{name}}', {
              name: pin.name
            })}
            className={cn(
              'absolute top-1/2 right-1 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground opacity-0 group-focus-within/pin:opacity-100 group-hover/pin:opacity-100 hover:text-foreground data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100',
              FOCUS_RING
            )}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={actions.openInSplit}>
            <Columns2 />
            {t('fleet.browserNewTab.openInSplit', 'Open in a split')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={actions.edit}>
            <Pencil />
            {t('fleet.browserNewTab.editPin', 'Edit name or address…')}
          </DropdownMenuItem>
          <DropdownMenuCheckboxItem checked={everywhere} onSelect={actions.toggleEverywhere}>
            {t('fleet.browserNewTab.showEverywhere', 'Show in every project')}
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem disabled={!canMoveLeft} onSelect={() => actions.shift(-1)}>
            <ArrowLeft />
            {t('fleet.browserNewTab.moveLeft', 'Move left')}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMoveRight} onSelect={() => actions.shift(1)}>
            <ArrowRight />
            {t('fleet.browserNewTab.moveRight', 'Move right')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={actions.unpin}>
            <X />
            {t('fleet.browserNewTab.unpin', 'Unpin')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
