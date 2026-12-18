// Forca fork: a cover or site icon that falls back to a music note when it fails to load
// (fleet/plans/media-player.md, step 2).
import React from 'react'
import { Music } from 'lucide-react'

export function NowPlayingPicture({
  src,
  className,
  iconSize
}: {
  src: string | null
  className: string
  iconSize: number
}): React.JSX.Element {
  const [failed, setFailed] = React.useState<string | null>(null)
  if (!src || failed === src) {
    return <Music size={iconSize} aria-hidden className="shrink-0 text-muted-foreground" />
  }
  return <img src={src} alt="" className={className} onError={() => setFailed(src)} />
}
