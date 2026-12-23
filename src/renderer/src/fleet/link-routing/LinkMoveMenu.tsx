import { useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { useSpaceCatalog, useSpaceList } from '../spaces/space-data'
import { movePlaces, rankPlaces, type MovePlace } from './move-places'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 5): the Move ▾ picker of a link's chip, its
 * tab's "Why here?", the Unsorted list and the Links page. Where you were first, then recent
 * workspaces; typing searches every space and workspace, folder and remote ones too. Moving
 * teaches Forca where links like this belong.
 */

export type LandingPlace = { worktreeId: string; name: string; spaceName: string | null }

export function placeLabel(place: LandingPlace): string {
  return place.spaceName && place.spaceName !== place.name
    ? `${place.spaceName} · ${place.name}`
    : place.name
}

function PlaceRow({ place, text }: { place: MovePlace; text: string }): React.JSX.Element {
  return (
    <>
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full bg-muted-foreground/40"
        style={place.spaceColor ? { backgroundColor: place.spaceColor } : undefined}
      />
      <span className="min-w-0 flex-1 truncate">{text}</span>
    </>
  )
}

/** The picker's body, mounted only while it is open, so closed chips read no workspaces. */
function MovePlaces({
  backTo,
  here,
  except,
  onMove
}: {
  backTo: LandingPlace | null
  here: boolean
  except: string | null
  onMove: (worktreeId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const catalog = useSpaceCatalog()
  const spaces = useSpaceList()
  const [query, setQuery] = useState('')
  const places = useMemo(() => movePlaces(catalog, spaces), [catalog, spaces])
  const searching = query.trim() !== ''
  // Before you type, "Back to …" comes first and is not listed again below.
  const left = new Set([except, searching ? null : backTo?.worktreeId].filter((id) => id != null))
  const { shown, more } = rankPlaces(places, query, left)
  const back = backTo ? places.find((entry) => entry.worktreeId === backTo.worktreeId) : null
  return (
    <Command shouldFilter={false}>
      <CommandInput
        variant="picker"
        value={query}
        onValueChange={setQuery}
        placeholder={t('fleet.linkRouting.picker.find', 'Find a space or workspace…')}
      />
      <CommandList className="max-h-72">
        <CommandEmpty>
          {t('fleet.linkRouting.picker.none', 'No space or workspace matches “{{query}}”', {
            query: query.trim()
          })}
        </CommandEmpty>
        {backTo && back && !searching ? (
          <CommandGroup>
            <CommandItem value={`back:${back.worktreeId}`} onSelect={() => onMove(back.worktreeId)}>
              <PlaceRow
                place={back}
                text={
                  here
                    ? t('fleet.linkRouting.moveHere', 'Here, in {{place}}', {
                        place: placeLabel(backTo)
                      })
                    : t('fleet.linkRouting.moveBack', 'Back to {{place}}', {
                        place: placeLabel(backTo)
                      })
                }
              />
            </CommandItem>
          </CommandGroup>
        ) : null}
        {shown.length > 0 ? (
          <CommandGroup
            heading={
              searching
                ? t('fleet.linkRouting.picker.matches', 'Matches')
                : t('fleet.linkRouting.recent', 'Recent')
            }
          >
            {shown.map((place) => (
              <CommandItem
                key={place.worktreeId}
                value={place.worktreeId}
                onSelect={() => onMove(place.worktreeId)}
              >
                <PlaceRow place={place} text={placeLabel(place)} />
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {more > 0 ? (
          <p className="px-3 py-1.5 text-[11px] text-muted-foreground">
            {searching
              ? t('fleet.linkRouting.picker.moreMatches', '{{count}} more. Type more to narrow.', {
                  count: more,
                  defaultValue_one: '{{count}} more. Type more to narrow.'
                })
              : t('fleet.linkRouting.picker.moreAll', '{{count}} more. Type to find them.', {
                  count: more,
                  defaultValue_one: '{{count}} more. Type to find it.'
                })}
          </p>
        ) : null}
      </CommandList>
    </Command>
  )
}

export function LinkMoveMenu({
  backTo,
  here,
  except = null,
  onMove,
  trigger = null
}: {
  /** Where you were (or are), offered first. */
  backTo: LandingPlace | null
  /** You are still there (the link landed quietly, or waits in Unsorted): "Here, in …". */
  here: boolean
  /** Where the page is now: not offered. */
  except?: string | null
  onMove: (worktreeId: string) => void
  /** The sidebar's own icon button; else a "Move ▾" button. */
  trigger?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  // Why: in a link's chip the picker sits in a toast, and sonner's toaster gives focus back to
  // what you used before once focus leaves the toast. The picker is portaled outside the toast, so
  // its search box taking focus counted as leaving, and the picker closed at once. Focus that only
  // moves between the Move button and the picker stays here, out of the toaster's reach.
  const keepFocusHere = (event: React.FocusEvent<HTMLElement>): void => {
    const next = event.relatedTarget
    if (
      next instanceof Node &&
      (event.currentTarget.contains(next) || pickerRef.current?.contains(next))
    ) {
      event.stopPropagation()
    }
  }
  return (
    <span className="contents" onBlur={keepFocusHere}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          {trigger ?? (
            <Button type="button" variant="ghost-muted" size="sm-notice">
              {t('fleet.linkRouting.move', 'Move')}
              <ChevronDown />
            </Button>
          )}
        </PopoverTrigger>
        <PopoverContent
          ref={pickerRef}
          align="end"
          tone="panel"
          className="w-80 p-0"
          data-testid="fleet-link-move-picker"
        >
          {open ? (
            <MovePlaces
              backTo={backTo}
              here={here}
              except={except}
              onMove={(target) => {
                setOpen(false)
                onMove(target)
              }}
            />
          ) : null}
        </PopoverContent>
      </Popover>
    </span>
  )
}
