import { Columns2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { besideBlockFor, isRowInRoomOnScreen, putBeside, rowPart } from './outside-splits'

/**
 * Forca fork (fleet/plans/simple-screens.md, "Outside rooms: a split"): "Beside" in a sidebar row's
 * menu puts the row's thing (its whole room, for a room's row) beside what the screen shows, as a
 * split; ⌥-click on the row does the same. Not on rows of the room on screen: those have "Show
 * too". Shown disabled, with the reason, at four parts or for a second room.
 */
export function BesideRowMenuItem({
  worktreeId,
  tabId,
  onDone
}: {
  worktreeId: string
  tabId: string
  onDone: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  // The menu is drawn when it opens, so this reads the screen as it is then.
  const answer = useAppStoreFields(
    ['groupsByWorktree', 'unifiedTabsByWorktree', 'layoutByWorktree', 'activeGroupIdByWorktree'],
    () => {
      const part = rowPart(worktreeId, tabId)
      if (!part || (part.kind === 'room' && isRowInRoomOnScreen(worktreeId, part.chat))) {
        return 'hidden'
      }
      return besideBlockFor(worktreeId, tabId) ?? ''
    }
  )
  if (answer === 'hidden') {
    return null
  }
  const reason =
    answer === 'full'
      ? t('fleet.splits.beside.full', 'A split shows up to four parts')
      : answer === 'room'
        ? t('fleet.splits.beside.room', 'A split shows one room at a time')
        : null
  return (
    <DropdownMenuItem
      data-split-beside={tabId}
      disabled={reason !== null}
      onSelect={() => {
        putBeside(worktreeId, tabId)
        onDone()
      }}
    >
      <Columns2 className="size-3.5" />
      <span className="flex min-w-0 flex-col">
        <span>{t('fleet.splits.beside.label', 'Beside (⌥-click)')}</span>
        {reason ? (
          <span data-split-beside-reason className="text-[11px] text-muted-foreground">
            {reason}
          </span>
        ) : null}
      </span>
    </DropdownMenuItem>
  )
}
