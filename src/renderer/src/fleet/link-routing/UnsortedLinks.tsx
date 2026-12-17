import React, { useState } from 'react'
import { FolderInput, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { SectionLabel } from '../spaces/SpaceRows'
import { placeLabel } from './LinkMoveMenu'
import { openUnsortedHere } from './land-link'
import { moveUnsortedTo, recentPlaces } from './link-moves'
import { spaceLooks } from '../spaces/space-home'
import { spaceWorkspace } from './link-spaces'
import { useLinkRouting, type UnsortedLink } from './link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, step 6): links Forca was not sure about, when
 * Settings › Links sends them here instead of opening them. A click opens one where you are;
 * Move sends it to a workspace and teaches Forca, as a chip's Move does.
 */

// Rows shown before "Show all".
const FEW = 5

// A row's Move and Remove buttons: shown on hover or keyboard focus, like other sidebar rows.
const ROW_ICON =
  'grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground opacity-0 outline-none group-hover:opacity-100 hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5'

function addressParts(url: string): { host: string; rest: string } {
  try {
    const parsed = new URL(url)
    const rest = `${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}`
    return { host: parsed.host || url, rest }
  } catch {
    return { host: url, rest: '' }
  }
}

/** The store now, read outside render hooks: the Move menu reads it once as it opens. */
function readAppState(): AppState {
  return useAppStore.getState()
}

function MovePlaces({ id }: { id: string }): React.JSX.Element {
  const t = useTranslate()
  // Read once while the menu is open; it closes before the list could change.
  const places = recentPlaces(readAppState(), null, null)
  return (
    <>
      <DropdownMenuLabel>{t('fleet.linkRouting.unsorted.moveTo', 'Move to')}</DropdownMenuLabel>
      {places.map((target) => (
        <DropdownMenuItem
          key={target.worktreeId}
          onSelect={() => moveUnsortedTo(id, target.worktreeId)}
        >
          {placeLabel(target)}
        </DropdownMenuItem>
      ))}
    </>
  )
}

/** Haiku's guess for this link (step 7): one click moves it to that space and teaches Forca. */
function SuggestedMove({ link }: { link: UnsortedLink }): React.JSX.Element | null {
  const t = useTranslate()
  const name = link.suggestion ? spaceLooks(link.suggestion)?.name : null
  if (!link.suggestion || !name) {
    return null
  }
  const spaceId = link.suggestion
  return (
    <button
      type="button"
      data-testid="fleet-unsorted-suggestion"
      title={t('fleet.linkRouting.unsorted.suggestTitle', 'Haiku thinks this is for {{space}}', {
        space: name
      })}
      onClick={() => {
        const target = spaceWorkspace(readAppState(), spaceId)
        if (target) {
          moveUnsortedTo(link.id, target)
        }
      }}
      className="max-w-24 shrink-0 truncate rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      {t('fleet.linkRouting.unsorted.suggest', '→ {{space}}', { space: name })}
    </button>
  )
}

export function UnsortedRow({ link }: { link: UnsortedLink }): React.JSX.Element {
  const t = useTranslate()
  const { host, rest } = addressParts(link.url)
  const from = link.sender
    ? t('fleet.linkRouting.unsorted.from', 'from {{app}}', { app: link.sender.name })
    : null
  return (
    <div
      data-testid="fleet-unsorted-link"
      className="group flex items-center gap-0.5 rounded-md pr-1 hover:bg-foreground/[0.06]"
    >
      <button
        type="button"
        title={link.url}
        onClick={() => void openUnsortedHere(link.id)}
        className="min-w-0 flex-1 px-2 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="block truncate text-[12px] text-foreground/90">{host}</span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {[rest, from].filter(Boolean).join(' · ')}
        </span>
      </button>
      <SuggestedMove link={link} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t('fleet.linkRouting.unsorted.move', 'Move to a workspace')}
            className={`${ROW_ICON} data-[state=open]:opacity-100`}
          >
            <FolderInput />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <MovePlaces id={link.id} />
        </DropdownMenuContent>
      </DropdownMenu>
      <button
        type="button"
        aria-label={t('fleet.linkRouting.unsorted.remove', 'Remove')}
        onClick={() => useLinkRouting.getState().removeUnsorted(link.id)}
        className={ROW_ICON}
      >
        <X />
      </button>
    </div>
  )
}

/** The sidebar's Unsorted list. Hidden while it is empty. */
export function UnsortedLinks(): React.JSX.Element | null {
  const t = useTranslate()
  const links = useLinkRouting((state) => state.unsorted)
  const [all, setAll] = useState(false)
  if (links.length === 0) {
    return null
  }
  const shown = all ? links : links.slice(0, FEW)
  return (
    <section data-testid="fleet-unsorted-links" className="px-1">
      <div className="flex items-center justify-between pr-1">
        <SectionLabel>
          {t('fleet.linkRouting.unsorted.title', 'Unsorted · {{count}}', {
            count: links.length
          })}
        </SectionLabel>
        <button
          type="button"
          onClick={() => useLinkRouting.getState().clearUnsorted()}
          className="pt-2 text-[11px] text-muted-foreground hover:text-foreground"
        >
          {t('fleet.linkRouting.unsorted.clear', 'Clear')}
        </button>
      </div>
      {shown.map((link) => (
        <UnsortedRow key={link.id} link={link} />
      ))}
      {links.length > FEW ? (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          {all
            ? t('fleet.linkRouting.unsorted.fewer', 'Show fewer')
            : t('fleet.linkRouting.unsorted.all', 'Show all {{count}}', { count: links.length })}
        </button>
      ) : null}
    </section>
  )
}
