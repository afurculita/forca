import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { goToWorkspaceTab } from '../../browser/new-tab/new-tab-open'
import { openTabIn } from '../../browser/sidebar-tabs/open-tabs'
import type { SpaceInfo } from '../../spaces/space-data'
import type { SpaceCatalog } from '../../spaces/space-workspaces'
import { moveLanding, undoLanding } from '../land-in'
import { linkReasonText } from '../link-reason-text'
import { pageNow, useLinkLog, type LandingRecord } from '../link-log'
import { LinkMoveMenu, type LandingPlace } from '../LinkMoveMenu'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 4): the Links page's newest landings, from
 * the landing record. Each says where and why, and keeps Show, Move and Undo.
 */

// Landings shown, newest first.
const SHOWN = 8
// Places the Move menu offers.
const MOVE_PLACES = 6

/** Shows the page the link opened, or opens it again where it landed if it was closed. */
function showLanding(landing: LandingRecord): void {
  const page = pageNow(landing.tabId)
  if (page) {
    goToWorkspaceTab(page.worktreeId, landing.tabId)
    return
  }
  activateAndRevealWorkspace(landing.worktreeId)
  openTabIn(landing.worktreeId, landing.url)
}

function addressText(url: string): string {
  if (!URL.canParse(url)) {
    return url
  }
  const parsed = new URL(url)
  return `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`
}

export type PlaceBook = {
  place: (worktreeId: string) => LandingPlace | null
  color: (worktreeId: string) => string | null
  recent: (except: string) => LandingPlace[]
}

/** Names and colours of workspaces, from the space catalog the page already reads. */
export function placeBook(catalog: SpaceCatalog, spaces: readonly SpaceInfo[]): PlaceBook {
  const byId = new Map(spaces.map((space) => [space.id, space]))
  const all = [...catalog.bySpace.entries()].flatMap(([spaceId, workspaces]) =>
    workspaces.map((workspace) => ({ workspace, space: byId.get(spaceId) ?? null }))
  )
  const toPlace = (entry: (typeof all)[number]): LandingPlace => ({
    worktreeId: entry.workspace.id,
    name: entry.workspace.displayName,
    spaceName: entry.space?.name ?? null
  })
  const find = (worktreeId: string) => all.find((entry) => entry.workspace.id === worktreeId)
  return {
    place: (worktreeId) => {
      const entry = find(worktreeId)
      return entry ? toPlace(entry) : null
    },
    color: (worktreeId) => find(worktreeId)?.space?.color ?? null,
    recent: (except) =>
      all
        .filter((entry) => entry.workspace.id !== except)
        .sort((a, b) => b.workspace.lastActivityAt - a.workspace.lastActivityAt)
        .slice(0, MOVE_PLACES)
        .map(toPlace)
  }
}

function RecentRow({ landing, book }: { landing: LandingRecord; book: PlaceBook }) {
  const t = useTranslate()
  const where = book.place(landing.worktreeId)
  const color = book.color(landing.worktreeId)
  const backTo = landing.before && landing.before !== landing.worktreeId ? landing.before : null
  const why = [
    landing.reason ? linkReasonText(t, landing.reason) : null,
    landing.sender
      ? t('fleet.linkRouting.page.from', 'from {{app}}', { app: landing.sender.name })
      : null
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <li
      data-testid="fleet-links-recent"
      className="flex items-center gap-3 border-b border-border/50 py-1.5 last:border-b-0"
    >
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full bg-muted-foreground/40"
        style={color ? { backgroundColor: color } : undefined}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm" title={landing.url}>
          {addressText(landing.url)}
        </p>
        <p className="truncate text-[12px] text-muted-foreground">
          {[where ? `${where.spaceName ?? where.name} · ${where.name}` : null, why]
            .filter(Boolean)
            .join(' — ')}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost-muted"
        size="sm-notice"
        onClick={() => showLanding(landing)}
      >
        {t('fleet.linkRouting.page.show', 'Show')}
      </Button>
      <LinkMoveMenu
        backTo={backTo ? book.place(backTo) : null}
        recent={book.recent(landing.worktreeId).filter((entry) => entry.worktreeId !== backTo)}
        here={false}
        onMove={(target) => moveLanding(landing, target)}
      />
      <Button
        type="button"
        variant="ghost-muted"
        size="sm-notice"
        onClick={() => undoLanding(landing, true)}
      >
        {t('fleet.linkRouting.undo', 'Undo')}
      </Button>
    </li>
  )
}

export function LinksRecent({ book }: { book: PlaceBook }): React.JSX.Element {
  const t = useTranslate()
  const landings = useLinkLog((state) => state.landings)
  if (landings.length === 0) {
    return (
      <p className="py-1.5 text-sm text-muted-foreground">
        {t(
          'fleet.linkRouting.page.noRecent',
          'Links from other apps show here once they open in Forca.'
        )}
      </p>
    )
  }
  return (
    <ul>
      {landings.slice(0, SHOWN).map((landing) => (
        <RecentRow key={landing.id} landing={landing} book={book} />
      ))}
    </ul>
  )
}
