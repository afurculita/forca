import { SquareStack } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useSharedStripFold } from './shared-strip-fold-store'
import type { RoomSharedStrip } from './use-room-shared-strip'
import './shared-tabs.css'

/**
 * Forca fork: the small icon a room pane's strip starts with. Shared tabs follow it. Click folds
 * the section to a count. Empty, it is a faint dashed box.
 */
export function RoomSharedHead({ strip }: { strip: RoomSharedStrip }): React.JSX.Element {
  const t = useTranslate()
  const toggle = useSharedStripFold((s) => s.toggle)
  const empty = strip.count === 0
  const title = empty
    ? t(
        'fleet.chatRooms.shared.emptyTitle',
        'Nothing shared yet. Right-click a tab and pick Share with all rooms.'
      )
    : strip.folded
      ? t('fleet.chatRooms.shared.showTitle', 'Shared with all rooms. Click to show them.')
      : t('fleet.chatRooms.shared.foldTitle', 'Shared with all rooms. Click to fold.')
  return (
    <button
      type="button"
      data-room-shared-head=""
      data-empty={empty ? '' : undefined}
      data-folded={strip.folded && !empty ? '' : undefined}
      // Ends the section here when no shared tab follows it.
      data-section-end={empty || strip.folded ? '' : undefined}
      className="forca-shared-head"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      title={title}
      aria-label={title}
      aria-expanded={empty ? undefined : !strip.folded}
      disabled={empty}
      onClick={() => toggle(strip.groupId)}
    >
      <SquareStack className="size-3" aria-hidden />
      {strip.folded && !empty ? <span>{strip.count}</span> : null}
    </button>
  )
}
