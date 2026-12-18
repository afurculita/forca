import { X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { PillToken } from './use-pill-tokens'
import { PILL_OVERRIDE, PILL_SEGMENT } from './pill-styles'
import { splitTokens, type PillRoom } from './pill-fold'

// Forca fork (fleet/plans/dev-pill.md): the dev pill's override tokens. Each shows what it changes
// and a ✕ that undoes it. Past three, the rest fold into `+N`; a public link never folds away.

/** `iconOnly`: a narrow address bar; the words stay in the token's label and tooltip. */
function TokenBody({
  token,
  iconOnly
}: {
  token: PillToken
  iconOnly?: boolean
}): React.JSX.Element {
  return (
    <>
      <token.Icon className={cn('size-3 shrink-0', token.spin && 'animate-spin')} />
      {iconOnly ? null : <span className="max-w-36 truncate">{token.label}</span>}
    </>
  )
}

function TokenView({
  token,
  iconOnly
}: {
  token: PillToken
  iconOnly: boolean
}): React.JSX.Element {
  const button = (
    <button
      type="button"
      {...token.data}
      aria-label={token.tooltip}
      className={cn(PILL_SEGMENT, 'pr-0.5 hover:brightness-110')}
      onClick={'dialog' in token.open ? token.open.dialog : undefined}
    >
      <TokenBody token={token} iconOnly={iconOnly} />
    </button>
  )
  return (
    <span
      className={cn('flex h-full shrink-0 items-center', PILL_OVERRIDE)}
      data-forca-pill-token={token.id}
    >
      {'menu' in token.open ? (
        <DropdownMenu modal={false}>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {token.tooltip}
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" side="bottom" sideOffset={6}>
            {token.open.menu}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {token.tooltip}
          </TooltipContent>
        </Tooltip>
      )}
      <button
        type="button"
        data-forca-pill-undo={token.id}
        aria-label={token.undoLabel}
        title={token.undoLabel}
        className="flex h-full items-center px-1 opacity-60 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onClick={token.undo}
      >
        <X className="size-3" />
      </button>
    </span>
  )
}

/** A folded token in the `+N` menu: its options (or dialog) and its undo. */
function FoldedToken({ token }: { token: PillToken }): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger {...token.data}>
        <TokenBody token={token} />
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent>
          {'menu' in token.open ? (
            token.open.menu
          ) : (
            <DropdownMenuItem onSelect={token.open.dialog}>
              {t('fleet.devPill.change', 'Change…')}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem data-forca-pill-undo={token.id} onSelect={token.undo}>
            <X />
            {token.undoLabel}
          </DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}

export function PillTokens({
  tokens,
  room
}: {
  tokens: readonly PillToken[]
  room: PillRoom
}): React.JSX.Element {
  const t = useTranslate()
  const { shown, folded } = splitTokens(tokens, room)
  return (
    <>
      {shown.map((token) => (
        <TokenView key={token.id} token={token} iconOnly={room === 'narrow'} />
      ))}
      {folded.length > 0 ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              data-forca-pill-more={folded.length}
              aria-label={t('fleet.devPill.more', '{{count}} more changes', {
                count: folded.length
              })}
              className={cn(PILL_SEGMENT, PILL_OVERRIDE, 'font-medium hover:brightness-110')}
            >
              +{folded.length}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom" sideOffset={6}>
            {folded.map((token) => (
              <FoldedToken key={token.id} token={token} />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </>
  )
}
