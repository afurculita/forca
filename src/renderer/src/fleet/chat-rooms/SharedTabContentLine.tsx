import { SquareStack } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Switch } from '@/components/ui/switch'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners, useIsSharedTab } from './tab-owner-store'
import { useChatRoomView, useRoomRightPanes } from './use-chat-room-view'
import { useRoomCount } from './use-room-shared-strip'

/**
 * Forca fork: one small muted line above a shared tab's content in a room, so the person knows
 * what they see here shows in every room. Nothing for other tabs or outside rooms.
 */
export function SharedTabContentLine({
  worktreeId,
  groupId,
  activeTabId
}: {
  worktreeId: string
  groupId: string
  activeTabId: string | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const view = useChatRoomView(worktreeId)
  const rightPanes = useRoomRightPanes(worktreeId, view)
  const shared = useIsSharedTab(worktreeId, activeTabId ?? '')
  const roomCount = useRoomCount(worktreeId)
  const terminal = useAppStoreKey(
    'unifiedTabsByWorktree',
    (byWorktree) =>
      (byWorktree[worktreeId] ?? []).find((tab) => tab.id === activeTabId)?.contentType ===
      'terminal'
  )
  const agentsCanType = useChatTabOwners(
    (s) =>
      workspaceOwners(s.byWorkspace, worktreeId).shared[activeTabId ?? '']?.agentsCanType === true
  )
  if (!view || !rightPanes.includes(groupId) || !activeTabId || !shared) {
    return null
  }
  return (
    <div
      data-shared-tab-line=""
      className="flex h-5 shrink-0 items-center gap-1.5 border-b border-border/60 px-3 text-[11px] text-muted-foreground"
    >
      <SquareStack className="size-3 text-[#5fb3aa]" aria-hidden />
      <span>
        {roomCount > 1
          ? t('fleet.chatRooms.shared.lineCount', 'Shared with all {{count}} rooms', {
              count: roomCount
            })
          : t('fleet.chatRooms.shared.line', 'Shared with every room in this space')}
      </span>
      {terminal ? (
        // Agents may only read a shared terminal unless the person allows it here.
        <label className="ml-auto flex items-center gap-1.5" data-shared-terminal-agents="">
          <span>{t('fleet.chatRooms.shared.agentsCanType', 'Agents can type')}</span>
          <Switch
            size="compact"
            checked={agentsCanType}
            aria-label={t('fleet.chatRooms.shared.agentsCanType', 'Agents can type')}
            onCheckedChange={(on) =>
              useChatTabOwners.getState().setAgentsCanType(worktreeId, activeTabId, on)
            }
          />
        </label>
      ) : null}
    </div>
  )
}
