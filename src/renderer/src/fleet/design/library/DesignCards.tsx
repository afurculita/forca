// Cards and rows for the Artifacts home: designs as live thumbnails, shared links as plain tiles.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link2, PenTool } from 'lucide-react'
import { getIntlLocale } from '@/i18n/i18n'
import {
  DESIGN_DEVICE_WIDTH,
  designEntryRelativePath,
  type DesignKind
} from '../../../../../shared/fleet/design/design-artifact'
import type { DesignListing } from '../../../../../shared/fleet/design/design-library'
import type { ArtifactListItem } from '../../../../../shared/artifacts/artifacts'
import { readDesignFile, resolveDesignWorkspace } from '../design-workspace-files'

export const KIND_LABEL: Record<DesignKind, string> = {
  prototype: 'Web page',
  mobile: 'Mobile app',
  deck: 'Slide deck'
}

/** A phone screen is taller than the card, so it is fitted by height and centred. */
const PHONE_SCREEN_HEIGHT = 780

export type ArtifactsHomeItem =
  | { type: 'design'; key: string; at: string; listing: DesignListing }
  | { type: 'shared'; key: string; at: string; item: ArtifactListItem }

export function formatShortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(getIntlLocale(), {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' })
  })
}

function useDesignHtml(listing: DesignListing): string | null {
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
  return html
}

function DesignThumbnail({ listing }: { listing: DesignListing }): React.JSX.Element {
  const html = useDesignHtml(listing)
  const boxRef = useRef<HTMLDivElement | null>(null)
  const [boxWidth, setBoxWidth] = useState(0)

  useLayoutEffect(() => {
    const element = boxRef.current
    if (!element) {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setBoxWidth(entry.contentRect.width)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const boxHeight = (boxWidth * 10) / 16
  const phone = listing.manifest.kind === 'mobile'
  const pageWidth = DESIGN_DEVICE_WIDTH[phone ? 'phone' : 'desktop']
  const scale = phone ? boxHeight / PHONE_SCREEN_HEIGHT : boxWidth / pageWidth
  const left = phone ? (boxWidth - pageWidth * scale) / 2 : 0

  return (
    <div ref={boxRef} className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
      {html === null || boxWidth === 0 ? (
        <PenTool className="absolute top-1/2 left-1/2 size-5 -translate-1/2 text-muted-foreground" />
      ) : (
        // Why no scripts: a thumbnail only needs the layout, and a page of live designs would cost CPU.
        <iframe
          title={listing.manifest.title}
          srcDoc={html}
          sandbox=""
          loading="lazy"
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute top-0 origin-top-left border-0 bg-white"
          style={{
            left,
            width: pageWidth,
            height: boxHeight / scale,
            transform: `scale(${scale})`
          }}
        />
      )}
    </div>
  )
}

function SharedThumbnail(): React.JSX.Element {
  return (
    <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-muted">
      <Link2 className="size-5 text-muted-foreground" />
    </div>
  )
}

function itemTitle(item: ArtifactsHomeItem): string {
  return item.type === 'design'
    ? item.listing.manifest.title
    : (item.item.artifact.title ?? item.item.artifact.originalFileName ?? 'Untitled')
}

function itemMeta(item: ArtifactsHomeItem): string {
  if (item.type === 'shared') {
    return 'Shared link'
  }
  const { listing } = item
  return `${KIND_LABEL[listing.manifest.kind]} · ${listing.workspaceName}`
}

export function ArtifactsHomeCard({
  item,
  onOpen
}: {
  item: ArtifactsHomeItem
  onOpen: (item: ArtifactsHomeItem) => void
}): React.JSX.Element {
  const date = formatShortDate(item.at)
  return (
    <button
      type="button"
      data-artifacts-home-card={item.key}
      onClick={() => onOpen(item)}
      className="group flex min-w-0 flex-col gap-2.5 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className="block rounded-xl border border-border bg-muted/60 p-3 transition-colors group-hover:border-foreground/25 group-hover:bg-muted">
        <span className="block overflow-hidden rounded-md shadow-sm ring-1 ring-border/60">
          {item.type === 'design' ? (
            <DesignThumbnail listing={item.listing} />
          ) : (
            <SharedThumbnail />
          )}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 px-1">
        <span className="truncate text-sm font-medium text-foreground">{itemTitle(item)}</span>
        <span className="truncate text-xs text-muted-foreground">
          {date ? `${date} · ` : ''}
          {itemMeta(item)}
        </span>
      </span>
    </button>
  )
}

export function ArtifactsHomeRow({
  item,
  onOpen
}: {
  item: ArtifactsHomeItem
  onOpen: (item: ArtifactsHomeItem) => void
}): React.JSX.Element {
  const Icon = item.type === 'design' ? PenTool : Link2
  return (
    <button
      type="button"
      data-artifacts-home-row={item.key}
      onClick={() => onOpen(item)}
      className="flex h-11 w-full min-w-0 items-center gap-3 border-b border-border px-2 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-none"
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{itemTitle(item)}</span>
      <span className="hidden w-56 shrink-0 truncate text-xs text-muted-foreground @min-[40rem]/rail-page:block">
        {itemMeta(item)}
      </span>
      <span className="w-20 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
        {formatShortDate(item.at)}
      </span>
    </button>
  )
}
