import React from 'react'
import { cn } from '@/lib/class-names'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { FileTypeIcon } from '@/components/icons/FileTypeIcon'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { LucideIcon } from 'lucide-react'
import { isLocalPage } from './tab-tidy'

/** The file path of a file:// address, or null. */
export function localPagePath(url: string | null): string | null {
  if (!isLocalPage(url) || !url) {
    return null
  }
  try {
    return decodeURIComponent(new URL(url).pathname)
  } catch {
    return null
  }
}

/** A file's icon as the file explorer and the tab strip draw it, by its type. */
export function FileIcon({
  filePath,
  className
}: {
  filePath: string
  className?: string
}): React.JSX.Element {
  return (
    <span data-forca-file-icon className="inline-flex shrink-0">
      <FileTypeIcon filePath={filePath} className={cn('size-4 shrink-0', className)} />
    </span>
  )
}

/**
 * A page's icon in the sidebar: its favicon, or, for a page read from this Mac (file://), the
 * file's own type icon, so local pages stand apart from web pages.
 */
export function PageIcon({
  url,
  favicon,
  loading,
  className
}: {
  url: string | null
  favicon: string | null
  loading: boolean
  className?: string
}): React.JSX.Element {
  const path = localPagePath(url)
  if (path && !loading) {
    return (
      <span data-forca-local-page-icon className="inline-flex shrink-0">
        <FileTypeIcon filePath={path} className={cn('size-4 shrink-0', className)} />
      </span>
    )
  }
  return (
    <BrowserFavicon
      faviconUrl={favicon}
      loading={loading}
      className={cn('size-4 shrink-0', className)}
      fallbackClassName="text-muted-foreground"
    />
  )
}

/**
 * The icon of any tab, read from the store: a page's favicon or local file icon, a file's type
 * icon, else the kind's own icon.
 */
export function TabIcon({
  worktreeId,
  contentType,
  entityId,
  fallback: Fallback,
  className
}: {
  worktreeId: string
  contentType: string
  entityId: string
  fallback: LucideIcon
  className?: string
}): React.JSX.Element {
  const page = useAppStoreKey('browserTabsByWorktree', (all) =>
    contentType === 'browser'
      ? (all[worktreeId]?.find((entry) => entry.id === entityId) ?? null)
      : null
  )
  const filePath = useAppStoreKey('openFiles', (files) =>
    contentType === 'editor' || contentType === 'diff'
      ? (files.find((file) => file.id === entityId)?.filePath ?? null)
      : null
  )
  if (page) {
    return (
      <PageIcon
        url={page.url}
        favicon={page.faviconUrl ?? null}
        loading={page.loading}
        className={className}
      />
    )
  }
  if (filePath) {
    return <FileIcon filePath={filePath} className={className} />
  }
  return <Fallback aria-hidden className={cn('size-4 shrink-0', className)} />
}
