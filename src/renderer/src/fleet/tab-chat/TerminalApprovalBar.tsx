import { useEffect, useMemo } from 'react'
import { SquareTerminal } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import type { TerminalSendApprovalRequest } from '../../../../shared/fleet/tab-chat/terminal-send-approval'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import {
  answerTerminalSend,
  useTerminalSendApprovals,
  watchTerminalSendApprovals
} from './terminal-send-approval-store'

const EDGE = 8

function useBarStyle(groupId: string): React.CSSProperties {
  return useMemo(() => {
    const anchor = tabGroupBodyAnchorName(groupId)
    return {
      position: 'absolute',
      positionAnchor: anchor,
      top: `calc(anchor(${anchor} top) + ${EDGE}px)`,
      left: `calc(anchor(${anchor} left) + ${EDGE}px)`,
      right: `calc(anchor(${anchor} right) + ${EDGE}px)`,
      zIndex: 45
    }
  }, [groupId])
}

function ApprovalBar({
  groupId,
  request,
  more
}: {
  groupId: string
  request: TerminalSendApprovalRequest
  more: number
}): React.JSX.Element {
  const t = useTranslate()
  const style = useBarStyle(groupId)
  const button = cn(
    'rounded border px-2 py-0.5 text-xs hover:bg-accent focus-visible:outline-none',
    ROOM_FOCUS_RING
  )
  return (
    <div
      style={style}
      data-terminal-approval={request.tabId}
      className="flex flex-col gap-1.5 rounded-md border border-amber-500/60 bg-popover p-2 text-popover-foreground shadow-lg"
    >
      <div className="flex items-center gap-1.5 text-xs">
        <SquareTerminal className="size-3.5 text-amber-600 dark:text-amber-400" />
        <span className="font-medium">
          {t('fleet.tabChat.approval.title', 'The agent wants to run this in the terminal')}
        </span>
        {more > 0 ? (
          <span className="text-muted-foreground">
            {t('fleet.tabChat.approval.more', '+{{count}} more waiting', { count: more })}
          </span>
        ) : null}
      </div>
      <pre className="scrollbar-sleek max-h-24 overflow-auto rounded bg-muted px-2 py-1 font-mono text-xs whitespace-pre-wrap break-all">
        {request.text}
      </pre>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className={cn(
            button,
            'border-transparent bg-primary text-primary-foreground hover:bg-primary/90'
          )}
          onClick={() => answerTerminalSend(request.requestId, 'run')}
        >
          {t('fleet.tabChat.approval.run', 'Run')}
        </button>
        <button
          type="button"
          className={button}
          onClick={() => answerTerminalSend(request.requestId, 'skip')}
        >
          {t('fleet.tabChat.approval.skip', 'Skip')}
        </button>
        <button
          type="button"
          className={button}
          onClick={() => answerTerminalSend(request.requestId, 'allow-rest')}
        >
          {t('fleet.tabChat.approval.allowRest', 'Allow the rest of this task')}
        </button>
      </div>
    </div>
  )
}

/** Overlay seam part: one bar over each pane showing a terminal whose agent command waits. */
export function TerminalApprovalBars({ worktreeId }: { worktreeId: string }): React.JSX.Element {
  useEffect(() => watchTerminalSendApprovals(), [])
  const pending = useTerminalSendApprovals((s) => s.pending)
  const groups = useAppStoreFields(
    ['groupsByWorktree'],
    (state) => state.groupsByWorktree[worktreeId]
  )
  const bars = (groups ?? []).flatMap((group) => {
    const waiting = pending.filter(
      (item) => item.worktreeId === worktreeId && item.tabId === group.activeTabId
    )
    const first = waiting[0]
    return first ? [{ groupId: group.id, request: first, more: waiting.length - 1 }] : []
  })
  return (
    <>
      {bars.map((bar) => (
        <ApprovalBar key={bar.request.requestId} {...bar} />
      ))}
    </>
  )
}
