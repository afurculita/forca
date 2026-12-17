import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'

/**
 * Forca fork (fleet/plans/link-routing.md): the Move ▾ menu of a link's chip. Where you were
 * first, then recent workspaces. Moving teaches Forca where links like this belong.
 */

export type LandingPlace = { worktreeId: string; name: string; spaceName: string | null }

export function placeLabel(place: LandingPlace): string {
  return place.spaceName && place.spaceName !== place.name
    ? `${place.spaceName} · ${place.name}`
    : place.name
}

export function LinkMoveMenu({
  backTo,
  recent,
  here,
  onMove
}: {
  /** Where you were (or are), offered first. */
  backTo: LandingPlace | null
  recent: readonly LandingPlace[]
  /** You are still there (the link landed quietly, or waits in Unsorted): "Here, in …". */
  here: boolean
  onMove: (worktreeId: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!backTo && recent.length === 0) {
    return null
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost-muted" size="sm-notice">
          {t('fleet.linkRouting.move', 'Move')}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {backTo ? (
          <DropdownMenuItem onSelect={() => onMove(backTo.worktreeId)}>
            {here
              ? t('fleet.linkRouting.moveHere', 'Here, in {{place}}', {
                  place: placeLabel(backTo)
                })
              : t('fleet.linkRouting.moveBack', 'Back to {{place}}', {
                  place: placeLabel(backTo)
                })}
          </DropdownMenuItem>
        ) : null}
        {recent.length > 0 ? (
          <>
            {backTo ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel>{t('fleet.linkRouting.recent', 'Recent')}</DropdownMenuLabel>
            {recent.map((target) => (
              <DropdownMenuItem key={target.worktreeId} onSelect={() => onMove(target.worktreeId)}>
                {placeLabel(target)}
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
