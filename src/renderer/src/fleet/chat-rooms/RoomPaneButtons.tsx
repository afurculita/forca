import { ArrowRightLeft, PanelBottomClose } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { liveTabTitle } from './chat-chips-model'
import type { ChatRoomView } from './chat-room-model'
import { closeRoomRightPane } from './room-pane-close'
import { moveViewToPane, paneTakesView, useShownRoomRightPanes } from './room-panes'

const ICON_BUTTON =
  'grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

/**
 * Forca fork (LOCAL-313): a split pane on a room's right side has no tab strip, so its head gets
 * the two things the strip gave it: move the view on screen to another pane, and close the pane
 * (its views move to the pane next to it). Draws nothing while the right side is not split.
 */
export function RoomPaneButtons({
  view,
  groupId,
  tabId
}: {
  view: ChatRoomView
  groupId: string
  /** The view this pane shows, if any. */
  tabId: string | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const { worktreeId } = view
  const panes = useShownRoomRightPanes(worktreeId)
  const groups = useAppStoreKey('groupsByWorktree', (all) => all[worktreeId])
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  if (panes.length < 2 || !panes.includes(groupId)) {
    return null
  }
  const tab = tabId ? tabs?.find((entry) => entry.id === tabId) : undefined
  const otherPanes = tab
    ? panes.filter((id) => id !== groupId && paneTakesView(groups ?? [], id, tab))
    : []
  const paneTitle = (id: string): string => {
    const shown = groups?.find((group) => group.id === id)?.activeTabId
    const shownTab = shown ? tabs?.find((entry) => entry.id === shown) : undefined
    return shownTab
      ? t('fleet.chatRooms.pane.withView', 'The pane with {{title}}', {
          title: liveTabTitle(shownTab, pages)
        })
      : t('fleet.chatRooms.pane.empty', 'The empty pane')
  }
  const moveLabel = t('fleet.chatRooms.pane.moveTo', 'Move this view to another pane')
  const closeLabel = t('fleet.chatRooms.pane.close', 'Close this pane (its views move next door)')
  return (
    <>
      {tab && otherPanes.length > 0 ? (
        <DropdownMenu modal={false}>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-room-pane-move={groupId}
                  aria-label={moveLabel}
                  className={ICON_BUTTON}
                >
                  <ArrowRightLeft className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {moveLabel}
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="min-w-48">
            {otherPanes.map((id) => (
              <DropdownMenuItem
                key={id}
                data-room-pane-move-to={id}
                onSelect={() => moveViewToPane(worktreeId, tab.id, id)}
              >
                {paneTitle(id)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            data-room-pane-close={groupId}
            aria-label={closeLabel}
            onClick={() => closeRoomRightPane(worktreeId, groupId)}
            className={ICON_BUTTON}
          >
            <PanelBottomClose className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {closeLabel}
        </TooltipContent>
      </Tooltip>
    </>
  )
}
