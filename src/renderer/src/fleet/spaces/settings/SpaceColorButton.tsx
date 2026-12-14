import React from 'react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RepositoryIconColorSection } from '@/components/settings/repository/identity/RepositoryIconColorSection'
import type { SpaceInfo } from '../space-data'
import { SpaceSquare } from '../SpaceIcon'

/**
 * Forca fork: a project's coloured square; clicking it picks the colour. The colour is the
 * project's badge colour, so the sidebar badge changes with it.
 */
export function SpaceColorButton({
  space,
  withName = false,
  className
}: {
  space: SpaceInfo
  /** Show the project name next to the square, as a chip. */
  withName?: boolean
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-forca-space-color={space.id}
          aria-label={t('fleet.spaces.settings.changeColor', 'Change the colour of {{name}}', {
            name: space.name
          })}
          className={cn(
            'inline-flex min-w-0 items-center gap-1.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring',
            withName && 'border border-border py-1 pr-2.5 pl-1 text-xs hover:bg-accent/60',
            className
          )}
        >
          <SpaceSquare space={space} size="sm" plain />
          {withName ? <span className="truncate">{space.name}</span> : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={8} className="z-[110] w-auto">
        <RepositoryIconColorSection
          compact
          badgeColor={space.color}
          onBadgeColorChange={(badgeColor) =>
            void useAppStore.getState().updateRepo(space.id, { badgeColor })
          }
        />
      </PopoverContent>
    </Popover>
  )
}
