// Forca fork: three small moving bars that say "this plays sound" (fleet/plans/media-player.md,
// step 3). With reduced motion they stand still.
import type React from 'react'
import './now-playing.css'

export function SoundBars({ className }: { className?: string }): React.JSX.Element {
  return (
    <span aria-hidden className={['forca-sound-bars', className].filter(Boolean).join(' ')}>
      <i />
      <i />
      <i />
    </span>
  )
}
