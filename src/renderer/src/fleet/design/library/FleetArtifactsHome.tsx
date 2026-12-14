// The Artifacts page's All and Designs tabs: new-design tiles, then every design (and, on All, every
// shared link) as one grid or list, newest first. The Shared tab is upstream's own page.
import { useEffect, useRef, useState } from 'react'
import { LayoutGrid, List, ListFilter, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { RailPage, RailPageScroll } from '@/components/rail-page/RailPage'
import { RailPageHeader, RailPageRefreshButton } from '@/components/rail-page/RailPageHeader'
import { ArtifactListSearchField } from '@/components/artifacts/ArtifactListSearchField'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { DESIGN_KINDS, type DesignKind } from '../../../../../shared/fleet/design/design-artifact'
import {
  designUpdatedAt,
  filterDesignListings,
  type DesignListing
} from '../../../../../shared/fleet/design/design-library'
import type { ArtifactListItem } from '../../../../../shared/artifacts/artifacts'
import { openDesignTab } from '../design-actions'
import { resolveDesignWorkspace } from '../design-workspace-files'
import type { FleetArtifactsTabState } from './artifacts-home-tab'
import { FleetArtifactsTabBar } from './FleetArtifactsTabBar'
import { NEW_DESIGN_TILES, NewDesignTiles, startNewDesign } from './NewDesignTiles'
import {
  ArtifactsHomeCard,
  ArtifactsHomeRow,
  KIND_LABEL,
  type ArtifactsHomeItem
} from './DesignCards'
import { listDesigns } from './list-designs'

type Layout = 'grid' | 'list'
const LAYOUT_KEY = 'forca.artifacts.layout'

function readLayout(): Layout {
  return window.localStorage.getItem(LAYOUT_KEY) === 'list' ? 'list' : 'grid'
}

function openDesign(listing: DesignListing): void {
  if (!activateAndRevealWorkspace(listing.workspaceId)) {
    return
  }
  const workspace = resolveDesignWorkspace(listing.workspaceId)
  if (workspace) {
    openDesignTab(workspace, listing.slug)
  }
}

function homeItems(args: {
  listings: readonly DesignListing[]
  shared: readonly ArtifactListItem[]
  includeShared: boolean
  query: string
  kind: DesignKind | null
}): ArtifactsHomeItem[] {
  const designs: ArtifactsHomeItem[] = filterDesignListings(
    args.listings,
    args.query,
    args.kind
  ).map((listing) => ({
    type: 'design',
    key: `design:${listing.workspaceId}/${listing.slug}`,
    at: designUpdatedAt(listing.manifest),
    listing
  }))
  const needle = args.query.trim().toLowerCase()
  const shared: ArtifactsHomeItem[] =
    args.includeShared && args.kind === null
      ? args.shared
          .filter(({ artifact }) =>
            needle
              ? (artifact.title ?? artifact.originalFileName ?? '').toLowerCase().includes(needle)
              : true
          )
          .map((item) => ({
            type: 'shared',
            key: `shared:${item.artifact.slug}`,
            at: item.artifact.updatedAt,
            item
          }))
      : []
  return [...designs, ...shared].sort((a, b) => b.at.localeCompare(a.at))
}

export function FleetArtifactsHome({
  tabs,
  shared,
  onOpenShared
}: {
  tabs: FleetArtifactsTabState
  /** Upstream's loaded shared links; empty when signed out. */
  shared: readonly ArtifactListItem[]
  onOpenShared: (slug: string) => void
}): React.JSX.Element {
  const [listings, setListings] = useState<DesignListing[] | null>(null)
  const [scan, setScan] = useState(0)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<DesignKind | null>(null)
  const [layout, setLayout] = useState<Layout>(readLayout)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    void listDesigns().then((next) => {
      if (!cancelled) {
        setListings(next)
      }
    })
    return () => {
      cancelled = true
    }
  }, [scan])

  const chooseLayout = (next: Layout): void => {
    window.localStorage.setItem(LAYOUT_KEY, next)
    setLayout(next)
  }
  const items = homeItems({
    listings: listings ?? [],
    shared,
    includeShared: tabs.tab === 'all',
    query,
    kind
  })
  const open = (item: ArtifactsHomeItem): void => {
    if (item.type === 'design') {
      openDesign(item.listing)
    } else {
      onOpenShared(item.item.artifact.slug)
    }
  }
  const filtered = query.trim() !== '' || kind !== null

  return (
    <RailPage as="main" tabIndex={-1} className="outline-none" data-fleet-artifacts-home="">
      <RailPageHeader
        title="Artifacts"
        actions={
          <RailPageRefreshButton
            label="Look for designs again"
            busy={listings === null}
            onRefresh={() => {
              setListings(null)
              setScan((n) => n + 1)
            }}
          />
        }
      />
      <FleetArtifactsTabBar
        tabs={tabs}
        end={
          <>
            <ArtifactListSearchField
              inputRef={searchRef}
              query={query}
              onQueryChange={setQuery}
              onClear={() => setQuery('')}
              className="w-44"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant={kind ? 'secondary' : 'ghost-muted'}
                  size="icon-xs"
                  aria-label="Filter by kind"
                  title="Filter by kind"
                >
                  <ListFilter />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup
                  value={kind ?? 'any'}
                  onValueChange={(value) =>
                    setKind(DESIGN_KINDS.find((option) => option === value) ?? null)
                  }
                >
                  <DropdownMenuRadioItem value="any">Every kind</DropdownMenuRadioItem>
                  {DESIGN_KINDS.map((option) => (
                    <DropdownMenuRadioItem key={option} value={option}>
                      {KIND_LABEL[option]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost-muted"
              size="icon-xs"
              aria-label={layout === 'grid' ? 'Show as a list' : 'Show as a grid'}
              title={layout === 'grid' ? 'Show as a list' : 'Show as a grid'}
              onClick={() => chooseLayout(layout === 'grid' ? 'list' : 'grid')}
            >
              {layout === 'grid' ? <List /> : <LayoutGrid />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost-muted"
                  size="icon-xs"
                  aria-label="New design"
                  title="New design"
                >
                  <Plus />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {NEW_DESIGN_TILES.map(({ kind: tileKind, label, icon: Icon }) => (
                  <DropdownMenuItem key={tileKind} onSelect={() => startNewDesign(tileKind)}>
                    <Icon />
                    {label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />
      <RailPageScroll className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-(--rail-page-gutter) py-6">
          <NewDesignTiles />
          {listings === null ? (
            <p className="text-xs text-muted-foreground">Looking for designs…</p>
          ) : items.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {filtered
                ? 'Nothing matches. Clear the search or the kind filter.'
                : 'No designs yet. Pick a tile above, use + → New Design in a workspace, or “Open as design” on a chat visual. Designs are saved in each workspace’s design/ folder.'}
            </p>
          ) : layout === 'grid' ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-x-5 gap-y-7">
              {items.map((item) => (
                <ArtifactsHomeCard key={item.key} item={item} onOpen={open} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col border-t border-border">
              {items.map((item) => (
                <ArtifactsHomeRow key={item.key} item={item} onOpen={open} />
              ))}
            </div>
          )}
        </div>
      </RailPageScroll>
    </RailPage>
  )
}
