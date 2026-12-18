import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { devToolName } from './dev-tool-look'
import { toggleDevToolPin, useDevToolPins } from './dev-tool-pins-store'
import { MAX_PINS, type DevToolId } from './dev-tools-model'
import { PIN_DOT } from './dev-panel-styles'

/**
 * Forca fork (fleet/plans/dev-pill.md, step 3): a panel tile you can right-click to pin to the
 * pill's hover row, or unpin. A pinned tile has a small dot. The wrapper takes no space
 * (`display: contents`), so the tile stays a direct cell of the grid.
 */
export function PinnableTile({
  id,
  children
}: {
  id: DevToolId
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const pinned = useDevToolPins((state) => state.pins.includes(id))
  return (
    <div
      data-forca-dev-tile={id}
      data-pinned={pinned ? '' : undefined}
      className={cn('contents', pinned && PIN_DOT)}
      onContextMenu={(event) => {
        event.preventDefault()
        const name = devToolName(t, id)
        const outcome = toggleDevToolPin(id)
        if (outcome === 'full') {
          toast(
            t(
              'fleet.devPill.pinsFull',
              'The pill holds {{count}} tools. Right-click one to unpin it first.',
              {
                count: MAX_PINS
              }
            )
          )
          return
        }
        toast(
          outcome === 'pinned'
            ? t('fleet.devPill.pinned', 'Pinned {{name}} to the pill', { name })
            : t('fleet.devPill.unpinned', 'Unpinned {{name}}', { name })
        )
      }}
    >
      {children}
    </div>
  )
}
