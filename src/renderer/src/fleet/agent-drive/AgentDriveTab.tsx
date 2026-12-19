import { Bot, Check, Hand, Pause } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { useTranslate } from '@/i18n/use-translate'
import type { TerminalAgent } from '../../../../shared/agent-status/identity/terminal-agent'
import type { AgentDrive } from './use-agent-drive'
import './agent-drive.css'

// Forca fork: a browser tab an agent drives shows who drives it and what it is doing
// (designs 1 and 2 in fleet/plans/agent-tab-mockups/index.html).

function StateBadge({ drive }: { drive: AgentDrive }): React.JSX.Element | null {
  if (drive.state === 'needs') {
    return (
      <span className="orca-agent-drive-badge">
        <Hand className="size-2" strokeWidth={3} />
      </span>
    )
  }
  if (drive.state === 'done') {
    return (
      <span className="orca-agent-drive-badge">
        <Check className="size-2" strokeWidth={3} />
      </span>
    )
  }
  if (drive.state === 'paused') {
    return (
      <span className="orca-agent-drive-badge">
        <Pause className="size-2" strokeWidth={3} />
      </span>
    )
  }
  return null
}

/** The agent's icon; a plain bot when the chat behind the page isn't known. */
export function AgentFace({ agent }: { agent: TerminalAgent | null }): React.JSX.Element {
  return agent ? <AgentIcon agent={agent} size={11} /> : <Bot className="size-[11px]" />
}

/** Takes the favicon's place: the agent's face, a ring around the tab, and a state badge. */
export function FleetAgentDriveTabIcon({ drive }: { drive: AgentDrive }): React.JSX.Element {
  return (
    <>
      <span className="orca-agent-drive-ring" aria-hidden="true" />
      <span className="orca-agent-drive-avatar" aria-hidden="true">
        <AgentFace agent={drive.agent} />
        <StateBadge drive={drive} />
      </span>
    </>
  )
}

/** What the agent is doing on the page now, in plain words (the overview and spoken label). */
export function useAgentDriveLine(drive: AgentDrive, title: string): string {
  const t = useTranslate()
  switch (drive.state) {
    case 'needs':
      return t('fleet.agentDrive.tab.needs', 'needs you')
    case 'done':
      return t('fleet.agentDrive.tab.done', 'done')
    case 'paused':
      return t('fleet.agentDrive.tab.paused', "you're driving")
    case 'working':
      return drive.action ?? title
  }
}

/**
 * The tab's label while an agent drives it: the page's own title, the same words as its sidebar
 * row. Who drives it and what it is doing show on the icon (face, ring, state badge) and in the
 * spoken label, never in place of the name (FOR-461).
 */
export function FleetAgentDriveTabLabel({
  drive,
  title,
  className
}: {
  drive: AgentDrive
  title: string
  className: string
}): React.JSX.Element {
  const t = useTranslate()
  const line = useAgentDriveLine(drive, title)
  return (
    <span
      data-fleet-agent-drive-label=""
      className={`${className} mr-1`}
      aria-label={t('fleet.agentDrive.tab.aria', '{{name}} is using {{title}}: {{line}}', {
        name: drive.name,
        title,
        line
      })}
    >
      {title}
    </span>
  )
}
