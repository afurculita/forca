// Forca fork: the recap panel's Agents tab: the chat's own agent with its subagents as a tree,
// each with its state, job, files and result. Branches past the second level start closed.
import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { sessionRecapAgentColor } from '../../../../shared/fleet/session-recap/session-recap-text'
import {
  SESSION_RECAP_MAIN_AGENT,
  type SessionRecapAgent,
  type SessionRecapFacts
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { SessionRecapAgentDot } from './SessionRecapParts'
import { useSessionRecapStateWords } from './session-recap-state-words'

const OPEN_DEPTH = 2

function childrenOf(facts: SessionRecapFacts): Map<string, SessionRecapAgent[]> {
  const known = new Set(facts.agents.map((agent) => agent.id))
  const children = new Map<string, SessionRecapAgent[]>()
  for (const agent of facts.agents) {
    // A parent that is not in the roster (not loaded) hangs its child on the main agent.
    const parent = agent.parent && known.has(agent.parent) ? agent.parent : SESSION_RECAP_MAIN_AGENT
    children.set(parent, [...(children.get(parent) ?? []), agent])
  }
  return children
}

function fileCount(facts: SessionRecapFacts, agentId: string): number {
  return facts.files.filter((file) => file.agents.includes(agentId)).length
}

function Node({
  facts,
  agent,
  tree,
  depth
}: {
  facts: SessionRecapFacts
  agent: SessionRecapAgent | null
  tree: Map<string, SessionRecapAgent[]>
  depth: number
}): React.JSX.Element {
  const t = useTranslate()
  const words = useSessionRecapStateWords()
  const id = agent?.id ?? SESSION_RECAP_MAIN_AGENT
  const files = fileCount(facts, id)
  const kids = tree.get(id) ?? []
  const card = (
    <div className="rounded-md border border-border bg-card px-2.5 py-2 text-[12.5px]">
      <div className="flex items-center gap-1.5">
        <SessionRecapAgentDot color={sessionRecapAgentColor(facts, id)} />
        <b className="min-w-0 truncate">
          {agent ? agent.name : t('fleet.sessionRecap.mainAgent', 'Main agent')}
        </b>
        {agent ? <span className="text-muted-foreground">· {words[agent.state]}</span> : null}
        <span className="ms-auto shrink-0 text-[11px] text-muted-foreground">
          {t('fleet.sessionRecap.files', '{{count}} files', { count: files })}
        </span>
      </div>
      {agent ? (
        <>
          <div className="mt-0.5 text-muted-foreground">
            {t('fleet.sessionRecap.job', 'Job: {{job}}', { job: agent.job })}
          </div>
          {agent.last ? <div className="mt-0.5">{agent.last}</div> : null}
        </>
      ) : null}
    </div>
  )
  if (kids.length === 0) {
    return card
  }
  const list = (
    <ul className="m-0 mt-1.5 ms-2 flex list-none flex-col gap-1.5 border-s border-dashed border-border p-0 ps-3">
      {kids.map((kid) => (
        <li key={kid.id}>
          <Node facts={facts} agent={kid} tree={tree} depth={depth + 1} />
        </li>
      ))}
    </ul>
  )
  return (
    <details open={depth < OPEN_DEPTH}>
      <summary className="cursor-pointer list-none">{card}</summary>
      {list}
    </details>
  )
}

export function SessionRecapAgentTree({ facts }: { facts: SessionRecapFacts }): React.JSX.Element {
  return <Node facts={facts} agent={null} tree={childrenOf(facts)} depth={0} />
}
