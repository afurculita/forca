import React from 'react'
import { FileCode2 } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { isLocalPage } from './tab-tidy'

/**
 * A page's icon in the sidebar: its favicon, or a file icon for a page read from this Mac
 * (file://), so local pages stand apart from web pages.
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
  if (isLocalPage(url) && !loading) {
    return (
      <FileCode2
        aria-label="Page from this Mac"
        data-forca-local-page-icon
        className={cn('size-4 shrink-0 text-sky-600 dark:text-sky-400', className)}
      />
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
