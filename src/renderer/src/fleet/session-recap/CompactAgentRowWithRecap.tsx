// Forca fork: upstream's compact sidebar agent row, with the session recap peek on hover, what the
// chat's room holds in place of the agent's last words (RoomRowGlance), the
// key of the task the chat works on (fleet/plans/work-in-forca.md, phase A), and a "…" button that
// shows on hover and opens the chat's menu (the same items as a right-click, plus Archive), with a
// one-click Archive button beside it.
// Sidebars import this in place of the upstream row, so the seam is one import line.
import { useState } from 'react'
import type React from 'react'
import { Archive, ArchiveRestore, Ellipsis } from 'lucide-react'
import { CompactAgentRow as UpstreamCompactAgentRow } from '@/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { resolveAgentRowMenuTab } from '@/components/sidebar/workspace-actions/context-menu/agent-row-menu-target'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import { useChatTask } from '../trackers/sidebar/chat-task-index'
import { ChatPauseMark } from '../session-pause/ChatPauseMark'
import { useSessionPause } from '../session-pause/session-pause-client'
import { ChatTaskKey } from '../trackers/sidebar/ChatTaskKey'
import { openFleetTaskPage } from '../trackers/sidebar/open-in-tasks'
import { ChatArchiveMenuItem } from '../sidebar-menus/ChatArchiveMenuItem'
import { useChatArchive } from '../spaces/chat-archive-store'
import { ChatRowMoreMenuItems } from '../sidebar-menus/ChatRowMoreMenuItems'
import { fleetAgentRowMenuTab } from '../sidebar-menus/agent-row-menu-tab'
import { ForcaSessionRecapPeek } from './ForcaSessionRecapPeek'
import { RoomRowGlance } from './RoomRowGlance'

/** The menu's items, read once when it opens, the way the right-click menu does. */
function ChatRowMenuItems({
  agent,
  open
}: {
  agent: DashboardAgentRow
  open: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktreeId = agent.tab.worktreeId
  const [tab] = useState(() => {
    const state = useAppStore.getState()
    return fleetAgentRowMenuTab(state, worktreeId, resolveAgentRowMenuTab(state, worktreeId, agent))
  })
  return (
    <>
      <DropdownMenuItem onSelect={open}>
        {t('components.sidebar.agentRowMenu.open', 'Open')}
      </DropdownMenuItem>
      {tab ? (
        <ChatRowMoreMenuItems
          tab={tab}
          worktreeId={worktreeId}
          open={open}
          archiveKey={agent.paneKey}
        />
      ) : (
        <ChatArchiveMenuItem paneKey={agent.paneKey} />
      )}
    </>
  )
}

const ROW_BUTTON =
  'absolute top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded border border-border/60 bg-popover text-muted-foreground shadow-sm opacity-0 group-hover/chat-row:opacity-100 hover:text-foreground focus-visible:opacity-100'

/** One click archives the chat; on an archived chat it brings it back. */
function ChatRowArchiveButton({ paneKey }: { paneKey: string }): React.JSX.Element {
  const t = useTranslate()
  const archived = useChatArchive((state) => paneKey in state.archived)
  const label = archived
    ? t('fleet.chatRow.unarchiveChat', 'Unarchive chat')
    : t('fleet.chatRow.archiveChat', 'Archive chat')
  const Icon = archived ? ArchiveRestore : Archive
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-forca-chat-row-archive
      onClick={(event) => {
        event.stopPropagation()
        const store = useChatArchive.getState()
        if (archived) {
          store.unarchive([paneKey])
        } else {
          store.archive(paneKey)
        }
      }}
      onMouseDown={(event) => event.stopPropagation()}
      className={cn(ROW_BUTTON, 'end-6')}
    >
      <Icon className="size-3.5" />
    </button>
  )
}

function ChatRowMenuButton({
  agent,
  open
}: {
  agent: DashboardAgentRow
  open: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [shown, setShown] = useState(false)
  return (
    <DropdownMenu modal={false} open={shown} onOpenChange={setShown}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('bots.chats.actions', 'Chat actions')}
          title={t('bots.chats.actions', 'Chat actions')}
          data-forca-chat-row-menu
          // The row opens the chat on click; the button only opens the menu.
          onClick={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          className={cn(ROW_BUTTON, 'end-0.5', shown && 'opacity-100 text-foreground')}
        >
          <Ellipsis className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      {shown ? (
        <DropdownMenuContent
          align="end"
          sideOffset={2}
          className="scrollbar-sleek max-h-[70vh] min-w-52 overflow-y-auto"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <ChatRowMenuItems agent={agent} open={open} />
        </DropdownMenuContent>
      ) : null}
    </DropdownMenu>
  )
}

export function CompactAgentRow(
  props: React.ComponentProps<typeof UpstreamCompactAgentRow>
): React.JSX.Element {
  const { agent } = props
  const ownRow = agent.rowSource !== 'subagent' && !agent.childRow
  const sessionId = ownRow ? chatPaneKeySessionId(agent.paneKey) : null
  const task = useChatTask(sessionId)
  const paused = useSessionPause(sessionId) !== null
  // A chat's own row shows what its room holds instead of the agent's last words.
  const upstream = ownRow ? (
    <UpstreamCompactAgentRow {...props} hideStatusText extras={<RoomRowGlance agent={agent} />} />
  ) : (
    <UpstreamCompactAgentRow {...props} />
  )
  const row =
    task || paused ? (
      <div className="flex min-w-0 items-center gap-1">
        <div className="min-w-0 flex-1">{upstream}</div>
        <ChatPauseMark sessionId={sessionId} />
        {task ? (
          <ChatTaskKey sessionId={sessionId} onClick={() => openFleetTaskPage(task.ref)} />
        ) : null}
      </div>
    ) : (
      upstream
    )
  return (
    <ForcaSessionRecapPeek agent={agent}>
      {ownRow ? (
        <div className="group/chat-row relative min-w-0">
          {row}
          <ChatRowArchiveButton paneKey={agent.paneKey} />
          <ChatRowMenuButton
            agent={agent}
            open={() => props.onActivate(agent.tab.id, agent.activationPaneKey ?? agent.paneKey)}
          />
        </div>
      ) : (
        row
      )}
    </ForcaSessionRecapPeek>
  )
}
