// The Designs strip at the top of the Artifacts page: every design in this window's workspaces,
// newest first, as small live thumbnails. A click opens the design in its workspace.
import { useEffect, useState } from 'react'
import { PenTool, Plus, RefreshCw } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { RAIL_PAGE_GUTTER_X } from '@/components/rail-page/RailPage'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import {
  DESIGN_DEVICE_WIDTH,
  designEntryRelativePath,
  type DesignKind
} from '../../../../../shared/fleet/design/design-artifact'
import type { DesignListing } from '../../../../../shared/fleet/design/design-library'
import { openDesignTab } from '../design-actions'
import { readDesignFile, resolveDesignWorkspace } from '../design-workspace-files'
import { newDesignInActiveWorkspace } from '../entry/design-entry-actions'
import { listDesigns } from './list-designs'

const CARD_WIDTH = 224
const THUMB_HEIGHT = 140

const KIND_LABEL: Record<DesignKind, string> = {
  prototype: 'Web page',
  mobile: 'Mobile app',
  deck: 'Slide deck'
}

function openListing(listing: DesignListing): void {
  if (!activateAndRevealWorkspace(listing.workspaceId)) {
    return
  }
  const workspace = resolveDesignWorkspace(listing.workspaceId)
  if (workspace) {
    openDesignTab(workspace, listing.slug)
  }
}

function startNewDesign(): void {
  useAppStore.getState().setActiveView('terminal')
  void newDesignInActiveWorkspace()
}

function DesignThumbnail({ listing }: { listing: DesignListing }): React.JSX.Element {
  const [html, setHtml] = useState<string | null>(null)
  useEffect(() => {
    const workspace = resolveDesignWorkspace(listing.workspaceId)
    if (!workspace) {
      return
    }
    let cancelled = false
    void readDesignFile(workspace, designEntryRelativePath(listing.slug)).then((text) => {
      if (!cancelled) {
        setHtml(text)
      }
    })
    return () => {
      cancelled = true
    }
  }, [listing.workspaceId, listing.slug])

  const width = DESIGN_DEVICE_WIDTH[listing.manifest.kind === 'mobile' ? 'phone' : 'desktop']
  const scale = CARD_WIDTH / width
  return (
    <div className="relative overflow-hidden bg-muted" style={{ height: THUMB_HEIGHT }}>
      {html === null ? (
        <PenTool className="absolute top-1/2 left-1/2 size-5 -translate-1/2 text-muted-foreground" />
      ) : (
        // Why no scripts: a thumbnail only needs the layout, and twenty live pages would cost CPU.
        <iframe
          title={listing.manifest.title}
          srcDoc={html}
          sandbox=""
          loading="lazy"
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white"
          style={{ width, height: THUMB_HEIGHT / scale, transform: `scale(${scale})` }}
        />
      )}
    </div>
  )
}

function DesignCard({ listing }: { listing: DesignListing }): React.JSX.Element {
  const rounds = listing.manifest.rounds.length
  return (
    <button
      type="button"
      data-design-card={`${listing.workspaceId}/${listing.slug}`}
      onClick={() => openListing(listing)}
      className="flex shrink-0 flex-col overflow-hidden rounded-md border border-border bg-card text-left transition-colors hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      style={{ width: CARD_WIDTH }}
    >
      <DesignThumbnail listing={listing} />
      <span className="flex flex-col gap-0.5 border-t border-border px-2.5 py-2">
        <span className="truncate text-xs font-medium text-foreground">
          {listing.manifest.title}
        </span>
        <span className="truncate text-[11px] text-muted-foreground">
          {listing.workspaceName} · {KIND_LABEL[listing.manifest.kind]}
          {rounds > 0 ? ` · ${rounds} ${rounds === 1 ? 'round' : 'rounds'}` : ''}
        </span>
      </span>
    </button>
  )
}

export function DesignLibraryBand(): React.JSX.Element {
  const [listings, setListings] = useState<DesignListing[] | null>(null)
  const [scan, setScan] = useState(0)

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

  return (
    <section
      aria-label="Designs"
      data-fleet-design-library=""
      className="flex shrink-0 flex-col gap-2 border-b border-border py-3"
    >
      <div className={`flex items-center gap-2 ${RAIL_PAGE_GUTTER_X}`}>
        <h2 className="text-sm font-semibold text-foreground">Designs</h2>
        {listings && listings.length > 0 ? (
          <span className="text-xs text-muted-foreground tabular-nums">{listings.length}</span>
        ) : null}
        <span className="text-xs text-muted-foreground">in your workspaces’ design/ folders</span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost-muted"
            size="icon-xs"
            aria-label="Look for designs again"
            title="Look for designs again"
            onClick={() => setScan((n) => n + 1)}
          >
            <RefreshCw />
          </Button>
          <Button variant="outline" size="xs" onClick={startNewDesign}>
            <Plus />
            New design
          </Button>
        </div>
      </div>
      {listings === null ? (
        <p className={`text-xs text-muted-foreground ${RAIL_PAGE_GUTTER_X}`}>
          Looking for designs…
        </p>
      ) : listings.length === 0 ? (
        <p className={`text-xs text-muted-foreground ${RAIL_PAGE_GUTTER_X}`}>
          No designs yet. Start one here, from the + menu in a workspace, or with “Open as design”
          on a chat visual.
        </p>
      ) : (
        <div className={`scrollbar-sleek flex gap-3 overflow-x-auto pb-1 ${RAIL_PAGE_GUTTER_X}`}>
          {listings.map((listing) => (
            <DesignCard key={`${listing.workspaceId}/${listing.slug}`} listing={listing} />
          ))}
        </div>
      )}
    </section>
  )
}
