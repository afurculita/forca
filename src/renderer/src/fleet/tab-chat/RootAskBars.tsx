import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import { hasLooseChildren, workspaceLooseLinks } from '../chat-rooms/loose-tree-model'
import { useLooseTrees } from '../chat-rooms/loose-tree-store'
import { isSharedTab, workspaceOwners } from '../chat-rooms/tab-owner-model'
import { useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { tabChatTabIn, toggleTabChatFor } from './tab-chat-actions'
import { useTabChat } from './tab-chat-store'

const EDGE = 12

function useBarStyle(groupId: string): React.CSSProperties {
  return useMemo(() => {
    const anchor = tabGroupBodyAnchorName(groupId)
    return {
      position: 'absolute',
      positionAnchor: anchor,
      left: `calc(anchor(${anchor} left) + ${EDGE}px)`,
      right: `calc(anchor(${anchor} right) + ${EDGE}px)`,
      bottom: `calc(anchor(${anchor} bottom) + ${EDGE}px)`,
      zIndex: 40
    }
  }, [groupId])
}

function RootAskBar({
  worktreeId,
  groupId,
  onHide
}: {
  worktreeId: string
  groupId: string
  onHide: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const style = useBarStyle(groupId)
  const label = t('fleet.chatRooms.askAboutThis', 'Ask about this…')
  return (
    <div style={style} className="pointer-events-none flex justify-center">
      <div
        data-room-root-ask=""
        className="pointer-events-auto flex h-8 w-[min(360px,100%)] items-center rounded-full border border-border bg-popover/95 pr-1 shadow-md backdrop-blur"
      >
        <button
          type="button"
          onClick={() => toggleTabChatFor({ worktreeId, groupId })}
          className={cn(
            'flex h-full min-w-0 flex-1 items-center rounded-full px-3 text-left text-xs text-muted-foreground hover:text-foreground',
            ROOM_FOCUS_RING
          )}
        >
          <span className="truncate">{label}</span>
        </button>
        <button
          type="button"
          aria-label={t('fleet.chatRooms.askHide', 'Hide the Ask bar')}
          onClick={onHide}
          className={cn(
            'flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground',
            ROOM_FOCUS_RING
          )}
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

/**
 * Forca fork (fleet/plans/room-tree.md, step 6): an "Ask about this…" bar over each drawn pane
 * showing a room's root with no chat yet, a view others were opened from. It opens the tab chat; its "Let it
 * act" makes that agent the room's one chat.
 */
export function RootAskBars({
  worktreeId,
  drawn
}: {
  worktreeId: string
  /** The panes drawn now (use-drawn-panes.ts): a bar over another would fall to the top left. */
  drawn: ReadonlySet<string>
}): React.JSX.Element | null {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set())
  const enabled = useTabChat((s) => s.enabled)
  const openTabId = useTabChat((s) => (s.open?.worktreeId === worktreeId ? s.open.tabId : null))
  const loose = useLooseTrees((s) => workspaceLooseLinks(s.byWorkspace, worktreeId))
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  // A string, so the store hook sees an unchanged value between renders: "groupId tabId" lines.
  const paneKey = useAppStoreFields(['groupsByWorktree', 'unifiedTabsByWorktree'], (state) =>
    (state.groupsByWorktree[worktreeId] ?? [])
      .flatMap((group) => {
        const tab = tabChatTabIn(state, { worktreeId, groupId: group.id })
        return tab ? [`${group.id} ${tab.id}`] : []
      })
      .join('\n')
  )
  const panes = useMemo(
    () =>
      paneKey
        ? paneKey.split('\n').map((line) => {
            const [groupId = '', tabId = ''] = line.split(' ')
            return { groupId, tabId }
          })
        : [],
    [paneKey]
  )
  if (!enabled) {
    return null
  }
  const bars = panes.filter(
    ({ groupId, tabId }) =>
      drawn.has(groupId) &&
      tabId !== openTabId &&
      !hidden.has(tabId) &&
      !owners.links[tabId] &&
      !isSharedTab(owners, tabId) &&
      hasLooseChildren(loose, tabId)
  )
  return (
    <>
      {bars.map(({ groupId, tabId }) => (
        <RootAskBar
          key={groupId}
          worktreeId={worktreeId}
          groupId={groupId}
          onHide={() => setHidden((before) => new Set(before).add(tabId))}
        />
      ))}
    </>
  )
}
