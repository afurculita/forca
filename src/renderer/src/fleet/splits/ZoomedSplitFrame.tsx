import { Minimize2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { Button } from '@/components/ui/button'
import { useSplitZoom } from './split-zoom-store'

/**
 * Forca fork: holds the one split shown while it is zoomed, with a quiet chip at the bottom that
 * brings the other splits back (fleet/plans/split-layouts.md).
 */
export function ZoomedSplitFrame({
  worktreeId,
  hiddenCount,
  children
}: {
  worktreeId: string
  hiddenCount: number
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const shortcut = useOptionalShortcutLabel('fleet.split.zoom')
  const label = t('fleet.splits.showAll', 'Show all splits ({{count}} hidden)', {
    count: hiddenCount
  })
  return (
    <div
      className="relative flex flex-1 min-w-0 min-h-0 overflow-hidden"
      data-fleet-split-zoomed=""
    >
      {children}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center">
        <div className="pointer-events-auto opacity-70 transition-opacity hover:opacity-100">
          <Button
            type="button"
            variant="secondary-pill"
            size="pill"
            title={shortcut ? `${label} ${shortcut}` : label}
            data-fleet-split-show-all=""
            onClick={() => useSplitZoom.getState().clear(worktreeId)}
          >
            <Minimize2 aria-hidden />
            <span>{label}</span>
            {shortcut ? <span className="opacity-60">{shortcut}</span> : null}
          </Button>
        </div>
      </div>
    </div>
  )
}
