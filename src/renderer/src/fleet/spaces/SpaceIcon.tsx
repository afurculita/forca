import React from 'react'
import { cn } from '@/lib/class-names'
import { RepoIconGlyph } from '@/components/repo/repo-icon'
import type { SpaceInfo } from './space-data'
import { readableTextOn } from './space-colors'

const SQUARE_SIZE = {
  xs: { box: 'size-4 rounded-[4px] text-[8.5px]', glyph: 'size-3 text-[10px]' },
  sm: { box: 'size-5 rounded-[5px] text-[10px]', glyph: 'size-3.5 text-[12px]' },
  row: { box: 'size-[22px] rounded-[6px] text-[11px]', glyph: 'size-[15px] text-[13px]' },
  md: { box: 'size-6 rounded-[7px] text-[11px]', glyph: 'size-4 text-[14px]' },
  lg: { box: 'size-10 rounded-[10px] text-[17px]', glyph: 'size-6 text-[22px]' }
} as const

export type SpaceSquareSize = keyof typeof SQUARE_SIZE

/** The letter fallback: the project colour with a soft top light, so it reads as a tile. */
function letterStyle(color: string): React.CSSProperties {
  return {
    background: `linear-gradient(160deg, color-mix(in srgb, ${color} 82%, white) 0%, ${color} 55%, color-mix(in srgb, ${color} 88%, black) 100%)`,
    boxShadow: 'inset 0 0 0 0.5px rgb(255 255 255 / 0.22), 0 1px 1.5px rgb(0 0 0 / 0.25)',
    color: readableTextOn(color)
  }
}

/**
 * A space's mark: the project's own icon (Settings › Project identity: image, emoji, icon or
 * letters), else its first letter on the project colour. `plain` always draws the letter, for
 * colour pickers.
 */
export function SpaceSquare({
  space,
  size = 'md',
  plain = false,
  className
}: {
  space: SpaceInfo
  size?: SpaceSquareSize
  plain?: boolean
  className?: string
}): React.JSX.Element {
  const sizes = SQUARE_SIZE[size]
  const icon = plain ? null : space.icon
  const base = cn('grid shrink-0 place-items-center overflow-hidden', sizes.box, className)
  if (!icon) {
    return (
      <span
        aria-hidden
        data-forca-space-square=""
        className={cn(base, 'font-semibold uppercase leading-none tracking-tight')}
        style={letterStyle(space.color)}
      >
        {space.name.trim().charAt(0) || '·'}
      </span>
    )
  }
  // Pictures and letters fill the tile; emoji and icons sit on a faint tint of the project colour.
  const fills = icon.type === 'image' || icon.type === 'letters'
  return (
    <span
      aria-hidden
      data-forca-space-square=""
      data-forca-space-icon={icon.type}
      className={cn(base, icon.type === 'image' && 'ring-1 ring-border ring-inset')}
      style={
        fills
          ? undefined
          : {
              backgroundColor: `color-mix(in srgb, ${space.color} 20%, transparent)`,
              boxShadow: `inset 0 0 0 0.5px color-mix(in srgb, ${space.color} 40%, transparent)`
            }
      }
    >
      <RepoIconGlyph
        repoIcon={icon}
        color={space.color}
        className={fills ? 'size-full rounded-none' : sizes.glyph}
        iconClassName={
          icon.type === 'image'
            ? 'size-full rounded-none object-cover'
            : fills
              ? 'size-full rounded-none'
              : sizes.glyph
        }
      />
    </span>
  )
}
