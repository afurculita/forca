// Forca fork: upstream's compact sidebar agent row, with the session recap peek on hover and the
// key of the task the chat works on (fleet/plans/work-in-forca.md, phase A).
// Sidebars import this in place of the upstream row, so the seam is one import line.
import type React from 'react'
import { CompactAgentRow as UpstreamCompactAgentRow } from '@/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import { useChatTask } from '../trackers/sidebar/chat-task-index'
import { openFleetTaskPage } from '../trackers/sidebar/open-in-tasks'
import { ForcaSessionRecapPeek } from './ForcaSessionRecapPeek'

export function CompactAgentRow(
  props: React.ComponentProps<typeof UpstreamCompactAgentRow>
): React.JSX.Element {
  const { agent } = props
  const sessionId =
    agent.rowSource === 'subagent' || agent.childRow ? null : chatPaneKeySessionId(agent.paneKey)
  const task = useChatTask(sessionId)
  return (
    <ForcaSessionRecapPeek agent={agent}>
      {task ? (
        <div className="flex min-w-0 items-center gap-1">
          <div className="min-w-0 flex-1">
            <UpstreamCompactAgentRow {...props} />
          </div>
          <button
            type="button"
            title={task.title}
            onClick={() => openFleetTaskPage(task.ref)}
            className="shrink-0 rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            {task.key}
          </button>
        </div>
      ) : (
        <UpstreamCompactAgentRow {...props} />
      )}
    </ForcaSessionRecapPeek>
  )
}
