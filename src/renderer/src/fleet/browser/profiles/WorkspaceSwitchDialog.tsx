import { useEffect, useState } from 'react'
import { Bot } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useBrowserAgentDrivesAnyPage } from '@/components/browser-pane/agent-cursor/browser-agent-activity-state'
import { ProfileDot, useProfileName } from './ProfileDot'
import {
  applyWorkspaceProfile,
  useWorkspaceSwitchRequest,
  type FollowingTab,
  type WorkspaceSwitchRequest
} from './workspace-switch'

function TabRow({
  tab,
  moving,
  moveAnyway,
  onAgent,
  onMoveAnyway
}: {
  tab: FollowingTab
  moving: boolean
  moveAnyway: boolean
  onAgent: (tabId: string, agent: boolean) => void
  onMoveAnyway: (tabId: string, move: boolean) => void
}): React.JSX.Element {
  const agent = useBrowserAgentDrivesAnyPage(tab.pageIds)
  useEffect(() => onAgent(tab.id, agent), [agent, onAgent, tab.id])
  return (
    <li className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
      <span className="min-w-0 flex-1 truncate">{tab.title}</span>
      {agent && moving ? (
        <label className="flex shrink-0 items-center gap-1.5 text-status-warning-text">
          <Bot className="size-3.5" aria-hidden="true" />
          An agent is using this tab · move it too
          <Checkbox
            checked={moveAnyway}
            onCheckedChange={(checked) => onMoveAnyway(tab.id, checked === true)}
          />
        </label>
      ) : null}
    </li>
  )
}

function SwitchBody({ request }: { request: WorkspaceSwitchRequest }): React.JSX.Element {
  const setRequest = useWorkspaceSwitchRequest((state) => state.setRequest)
  const toName = useProfileName(request.toProfileId)
  const fromName = useProfileName(request.fromProfileId)
  const [move, setMove] = useState(true)
  const [agentTabs, setAgentTabs] = useState<ReadonlySet<string>>(new Set())
  const [moveAnyway, setMoveAnyway] = useState<ReadonlySet<string>>(new Set())
  const toggleIn =
    (setter: typeof setAgentTabs) =>
    (tabId: string, on: boolean): void =>
      setter((current) => {
        if (current.has(tabId) === on) {
          return current
        }
        const next = new Set(current)
        if (on) {
          next.add(tabId)
        } else {
          next.delete(tabId)
        }
        return next
      })
  const [onAgent] = useState(() => toggleIn(setAgentTabs))
  const [onMoveAnyway] = useState(() => toggleIn(setMoveAnyway))
  const count = request.tabs.length
  const skipped = request.tabs.filter((tab) => agentTabs.has(tab.id) && !moveAnyway.has(tab.id))
  const confirm = (): void => {
    const moveIds = move
      ? request.tabs.filter((tab) => !skipped.includes(tab)).map((tab) => tab.id)
      : []
    setRequest(null)
    applyWorkspaceProfile(request.worktreeId, request.profileId, moveIds)
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>
          <span className="flex items-center gap-2">
            Use <ProfileDot profileId={request.toProfileId} /> {toName} in {request.workspaceName}?
          </span>
        </DialogTitle>
        <DialogDescription>
          New browser tabs in this workspace will open in {toName}
          {request.profileId === null ? ', the project default' : ''}.
        </DialogDescription>
      </DialogHeader>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border px-3 py-2.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
        <Checkbox
          checked={move}
          onCheckedChange={(checked) => setMove(checked === true)}
          className="mt-0.5"
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">
            Also move the {count} open tab{count === 1 ? '' : 's'}
          </span>
          <span className="text-xs text-muted-foreground">
            {move
              ? `They reload and use the sign-ins of ${toName}. Anything typed into a page is lost.`
              : `They stay on ${fromName}. Each one shows its own profile dot.`}
          </span>
        </span>
      </label>
      <ul className="scrollbar-sleek max-h-40 overflow-y-auto">
        {request.tabs.map((tab) => (
          <TabRow
            key={tab.id}
            tab={tab}
            moving={move}
            moveAnyway={moveAnyway.has(tab.id)}
            onAgent={onAgent}
            onMoveAnyway={onMoveAnyway}
          />
        ))}
      </ul>
      {move && skipped.length > 0 ? (
        <p className="text-xs text-status-warning-text">
          Tabs an agent is using stay on {fromName}, so the agent is not cut off. Tick one to move
          it anyway.
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={() => setRequest(null)}>
          Cancel
        </Button>
        <Button type="button" size="sm" autoFocus onClick={confirm}>
          Switch profile
        </Button>
      </DialogFooter>
    </>
  )
}

/** Confirms a workspace's new profile: move its open tabs (ticked by default) or leave them. */
export function WorkspaceSwitchDialog(): React.JSX.Element {
  const request = useWorkspaceSwitchRequest((state) => state.request)
  const setRequest = useWorkspaceSwitchRequest((state) => state.setRequest)
  return (
    <Dialog open={request !== null} onOpenChange={(open) => (open ? null : setRequest(null))}>
      <DialogContent className="sm:max-w-md">
        {request ? (
          <SwitchBody key={`${request.worktreeId}:${request.profileId}`} request={request} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
