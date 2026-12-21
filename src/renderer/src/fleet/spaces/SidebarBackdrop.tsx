// Forca fork: the spaces sidebar's background, made from the Forca icon's own parts: the glass
// look's soft colour orbs and the Fin Orb mark, tinted with the space's colour. It stays faint so
// rows read as before; nothing moves, so it costs one paint.
import React from 'react'
import { MARK_LAYERS } from '../../../../shared/fleet/forca-icon-svg-kit'

const [ORB, FIN] = MARK_LAYERS.finOrb

// Bubbles over the fin, in the mark's 200-wide box: x, y, radius, opacity (percent).
const BUBBLES: readonly (readonly [number, number, number, number])[] = [
  [128, 92, 6, 24],
  [108, 62, 4, 18],
  [140, 40, 2.5, 14]
]

/** `color` is the space's colour; any CSS colour works. */
export function SidebarBackdrop({ color }: { color: string }): React.JSX.Element {
  const tint = (percent: number): string => `color-mix(in srgb, ${color} ${percent}%, transparent)`
  // A lighter partner for the space colour, like the icon's two-colour tile.
  const partner = (percent: number): string =>
    `color-mix(in srgb, color-mix(in oklch, ${color} 55%, white) ${percent}%, transparent)`
  return (
    <div
      aria-hidden
      data-forca-sidebar-backdrop
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* The top: two glows, like the glass tile's lit corner and its partner colour. */}
      <div
        className="absolute inset-x-0 top-0 h-56"
        style={{
          background: [
            `radial-gradient(120% 90% at 0% 0%, ${tint(30)}, transparent 70%)`,
            `radial-gradient(80% 70% at 100% 10%, ${partner(16)}, transparent 70%)`
          ].join(', ')
        }}
      />
      {/* Two soft orbs lower down, as in the glass material. */}
      <div
        className="absolute -left-16 top-[42%] size-56 rounded-full blur-3xl"
        style={{ background: tint(12) }}
      />
      <div
        className="absolute -right-20 bottom-24 size-64 rounded-full blur-3xl"
        style={{ background: partner(10) }}
      />
      {/* The Fin Orb mark, large and faint in the bottom corner above the dock, with a few
          bubbles rising from it. */}
      <svg viewBox="0 0 200 260" className="absolute -right-6 bottom-16 w-52 -rotate-[8deg]">
        <path d={ORB.d} transform="translate(0 60)" fill={tint(16)} />
        <path d={FIN.d} transform="translate(0 60)" fill={partner(14)} />
        {BUBBLES.map(([cx, cy, r, alpha]) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={tint(alpha)}
            strokeWidth={1.5}
          />
        ))}
      </svg>
    </div>
  )
}
