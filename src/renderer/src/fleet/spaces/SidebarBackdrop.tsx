// Forca fork: the background of the sidebar's pinned head (the space's name, status line and
// Start box), from the Forca icon's glass look: its lit corner in the space's colour and a lighter
// partner, and its orb turned into a fine grid of tiny dots that fades out from the top right.
// It lives only in the head and fades into the list under it, so the lists keep the plain
// sidebar colour. Nothing moves.
import React from 'react'

/**
 * Sits behind the head's content: the head needs `isolate` so this can go under its children
 * with `-z-10`. `color` is the space's colour; any CSS colour works.
 */
export function SidebarBackdrop({ color }: { color: string }): React.JSX.Element {
  const tint = (percent: number): string => `color-mix(in oklch, ${color} ${percent}%, transparent)`
  // A lighter partner for the space colour, like the icon's two-colour tile.
  const partner = (percent: number): string =>
    `color-mix(in oklch, color-mix(in oklch, ${color} 45%, white) ${percent}%, transparent)`
  return (
    <div
      aria-hidden
      data-forca-sidebar-backdrop
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      // The whole band fades into the list under it: no edge to see.
      style={{ maskImage: 'linear-gradient(to bottom, black 50%, transparent)' }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: [
            `radial-gradient(110% 130% at 0% 0%, ${tint(24)}, transparent 72%)`,
            `radial-gradient(70% 120% at 100% 0%, ${partner(12)}, transparent 70%)`
          ].join(', ')
        }}
      />
      {/* The orb as a texture: tiny dots, strongest in the top-right corner. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle, ${partner(38)} 1px, transparent 1.6px)`,
          backgroundSize: '10px 10px',
          backgroundPosition: '-5px -5px',
          maskImage: 'radial-gradient(85% 110% at 100% 0%, black, transparent 75%)'
        }}
      />
    </div>
  )
}
