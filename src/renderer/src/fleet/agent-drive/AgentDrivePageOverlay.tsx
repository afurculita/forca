import { useEffect, type RefObject } from 'react'
import { ArrowLeft, Hand, MessageCircle, ShipWheel } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { giveAgentWheelBack, takeAgentWheel } from './agent-drive-store'
import { useFleetAgentDrive, type AgentDrive } from './use-agent-drive'
import './agent-drive.css'

// Forca fork: design 6 in fleet/plans/agent-tab-mockups/index.html. Over a page an agent drives:
// the glow takes the state's colour, the cursor wears the agent's name, and a pill says what is
// happening with one button to take over.

function goToChat(drive: AgentDrive): void {
  if (drive.chatTabId) {
    useAppStore
      .getState()
      .activateTab(drive.chatTabId, drive.worktreeId ? { worktreeId: drive.worktreeId } : undefined)
  }
}

function PillText({ drive }: { drive: AgentDrive }): React.JSX.Element {
  const t = useTranslate()
  const name = drive.name
  switch (drive.state) {
    case 'needs':
      return (
        <>
          {t('fleet.agentDrive.pill.needs', '{{name}} needs you in the chat', {
            name
          })}
        </>
      )
    case 'done':
      return (
        <>
          {t('fleet.agentDrive.pill.done', '{{name}} is done with this page', {
            name
          })}
        </>
      )
    case 'paused':
      return (
        <>
          {t(
            'fleet.agentDrive.pill.paused',
            "You're driving. {{name}} waits until you give it back.",
            { name }
          )}
        </>
      )
    case 'working':
      return (
        <>
          {t('fleet.agentDrive.pill.working', '{{name}} is driving', { name })}
          {drive.action ? <span className="text-muted-foreground"> · {drive.action}</span> : null}
        </>
      )
  }
}

function PillAction({ drive }: { drive: AgentDrive }): React.JSX.Element | null {
  const t = useTranslate()
  if (drive.state === 'working') {
    return (
      <Button size="xs" variant="secondary-pill" onClick={() => takeAgentWheel(drive.pageId)}>
        <Hand className="size-3" />
        {t('fleet.agentDrive.pill.take', 'Take the wheel')}
      </Button>
    )
  }
  if (drive.state === 'paused') {
    return (
      <Button size="xs" onClick={() => giveAgentWheelBack(drive.pageId)}>
        <ShipWheel className="size-3" />
        {t('fleet.agentDrive.pill.giveBack', 'Give it back')}
      </Button>
    )
  }
  if (!drive.chatTabId) {
    return null
  }
  return (
    <Button size="xs" variant="secondary-pill" onClick={() => goToChat(drive)}>
      {drive.state === 'needs' ? (
        <MessageCircle className="size-3" />
      ) : (
        <ArrowLeft className="size-3" />
      )}
      {drive.state === 'needs'
        ? t('fleet.agentDrive.pill.openChat', 'Open the chat')
        : t('fleet.agentDrive.pill.backToChat', 'Back to the chat')}
    </Button>
  )
}

export function AgentDrivePageOverlay({
  browserPageId,
  containerRef
}: {
  browserPageId: string
  containerRef: RefObject<HTMLDivElement | null>
}): React.JSX.Element | null {
  const t = useTranslate()
  const drive = useFleetAgentDrive([browserPageId])
  const state = drive?.state
  const name = drive?.name

  // The glow and the cursor's name tag read these from the page's container.
  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }
    if (state) {
      container.dataset.fleetAgentDrive = state
      container.style.setProperty('--fleet-agent-name', JSON.stringify(name ?? 'Agent'))
    } else {
      delete container.dataset.fleetAgentDrive
      container.style.removeProperty('--fleet-agent-name')
    }
  }, [containerRef, state, name])

  if (!drive) {
    return null
  }
  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="orca-agent-drive-pill flex items-center gap-2 rounded-full bg-popover py-1 pr-1 pl-2 text-xs text-popover-foreground"
      >
        <span className="orca-agent-drive-avatar" aria-hidden="true">
          <AgentIcon agent={drive.agent} size={11} />
        </span>
        <span className="min-w-0 truncate">
          <PillText drive={drive} />
        </span>
        <PillAction drive={drive} />
      </div>
      {drive.steps.length > 0 && drive.state !== 'paused' ? (
        <div
          className="orca-agent-drive-log w-48 rounded-lg bg-popover/95 px-2.5 py-1.5 text-[11px] text-popover-foreground shadow-lg"
          aria-label={t('fleet.agentDrive.log.aria', 'What {{name}} did last', {
            name: drive.name
          })}
        >
          {drive.steps.map((step, index) => {
            const last = index === drive.steps.length - 1 && drive.state === 'working'
            return (
              <div
                key={`${index}-${step}`}
                className={last ? 'truncate' : 'truncate text-muted-foreground'}
              >
                {last ? '→ ' : '✓ '}
                {step}
              </div>
            )
          })}
        </div>
      ) : null}
    </>
  )
}
