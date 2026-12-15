// Forca fork: the open recap strip: summary on the left, files and agents on the right.
// It is a short look, not the full list: it keeps its own height and scrolls, shows the first few
// files and subagents, and links to the full recap panel for the rest.
import type React from 'react'
import { Button } from '@/components/ui/button'
import { useNativeChatChangedFileOpen } from '@/components/native-chat/files/use-native-chat-changed-file-open'
import { useNativeChatFileOpen } from '@/components/native-chat/links/actions/native-chat-link-click-context'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  sessionRecapAgentColor,
  sessionRecapShownPath
} from '../../../../shared/fleet/session-recap/session-recap-text'
import type {
  SessionRecapAgent,
  SessionRecapFacts,
  SessionRecapFile,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import {
  SessionRecapAgentDot,
  SessionRecapDoneList,
  SessionRecapHeading,
  SessionRecapLineCounts,
  SessionRecapGoal,
  SessionRecapNeedsYou,
  SessionRecapProblemList
} from './SessionRecapParts'
import { SessionRecapFooter, type SessionRecapFooterProps } from './SessionRecapFooter'
import type { SessionRecapPanelTab } from './SessionRecapPanel'
import { useSessionRecapStateWords } from './session-recap-state-words'

const FILE_LIMIT = 8
const AGENT_LIMIT = 4

export function SessionRecapFileRow({
  file,
  facts,
  root
}: {
  file: SessionRecapFile
  facts: SessionRecapFacts
  root: string | null
}): React.JSX.Element {
  const open = useNativeChatChangedFileOpen(file.path, !file.deleted)
  const shown = sessionRecapShownPath(file.path, root)
  const slash = shown.lastIndexOf('/')
  return (
    <li>
      <button
        type="button"
        disabled={!open}
        title={open?.tooltip ?? shown}
        onClick={open?.onOpen}
        className="flex w-full min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left text-[12px] hover:bg-accent hover:text-accent-foreground disabled:hover:bg-transparent"
      >
        <span className="flex shrink-0 gap-0.5">
          {file.agents.map((agent) => (
            <SessionRecapAgentDot key={agent} color={sessionRecapAgentColor(facts, agent)} />
          ))}
        </span>
        {/* The file name stays whole; a long folder loses its start ("…/cli/fleet/"), not its end. */}
        <span className="flex min-w-0 flex-1 font-mono">
          {slash !== -1 ? (
            <span className="min-w-0 truncate text-muted-foreground [direction:rtl]">
              <bdi>{shown.slice(0, slash + 1)}</bdi>
            </span>
          ) : null}
          <span
            className={cn('min-w-0 max-w-[80%] shrink-0 truncate', file.deleted && 'line-through')}
          >
            {shown.slice(slash + 1)}
          </span>
        </span>
        <SessionRecapLineCounts added={file.added} removed={file.removed} />
      </button>
    </li>
  )
}

/** Subagents that are still going come first: they are what the user wants to check on. */
function agentsByUrgency(agents: readonly SessionRecapAgent[]): SessionRecapAgent[] {
  const rank = (agent: SessionRecapAgent): number => (agent.state === 'working' ? 0 : 1)
  return [...agents].sort((a, b) => rank(a) - rank(b))
}

function ShowAll({ label, onClick }: { label: string; onClick?: () => void }): React.JSX.Element {
  return onClick ? (
    <Button variant="link" size="inlineText" className="mt-1 px-1 text-[12px]" onClick={onClick}>
      {label}
    </Button>
  ) : (
    <div className="mt-1 px-1 text-[12px] text-muted-foreground">{label}</div>
  )
}

function AgentList({
  facts,
  onShowAll
}: {
  facts: SessionRecapFacts
  onShowAll?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const state = useSessionRecapStateWords()
  const shown = agentsByUrgency(facts.agents).slice(0, AGENT_LIMIT)
  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        <li className="flex items-center gap-1.5 px-1 text-[12px]">
          <SessionRecapAgentDot color={1} />
          <b>{t('fleet.sessionRecap.mainAgent', 'Main agent')}</b>
        </li>
        {shown.map((agent) => (
          <li
            key={agent.id}
            className="flex min-w-0 items-center gap-1.5 px-1 text-[12px]"
            title={agent.last ? `${agent.job}\n\n${agent.last}` : agent.job}
          >
            <SessionRecapAgentDot color={sessionRecapAgentColor(facts, agent.id)} />
            <b className="shrink-0">{agent.name}</b>
            <span className="shrink-0 text-muted-foreground">· {state[agent.state]}</span>
            <span className="min-w-0 truncate text-muted-foreground">· {agent.job}</span>
          </li>
        ))}
      </ul>
      {facts.agents.length > AGENT_LIMIT ? (
        <ShowAll
          label={t('fleet.sessionRecap.showAllAgents', 'Show all {{count}} subagents', {
            count: facts.agents.length
          })}
          onClick={onShowAll}
        />
      ) : null}
    </>
  )
}

export function SessionRecapDetails({
  facts,
  summary,
  footer,
  onShowAll
}: {
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  footer: SessionRecapFooterProps
  /** Opens the full recap panel on one tab; without it the rest is only counted. */
  onShowAll?: (tab: SessionRecapPanelTab) => void
}): React.JSX.Element {
  const t = useTranslate()
  const root = useNativeChatFileOpen()?.worktreePath ?? null
  return (
    // The chat stays usable however long the recap gets: the strip never takes more than about
    // half the pane, and scrolls inside itself past that.
    <div className="grid max-h-[min(45vh,420px)] gap-x-5 gap-y-2 overflow-y-auto overscroll-contain px-3.5 pb-3 scrollbar-sleek @[560px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        {summary ? (
          <>
            <div className="mt-1 text-[13.5px] font-semibold leading-snug">{summary.headline}</div>
            {summary.goal ? (
              <div className="mt-1.5">
                <SessionRecapGoal text={summary.goal} />
              </div>
            ) : null}
            {summary.needsYou ? (
              <div className="mt-2">
                <SessionRecapNeedsYou text={summary.needsYou} />
              </div>
            ) : null}
            {summary.done.length ? (
              <>
                <SessionRecapHeading>{t('fleet.sessionRecap.done', 'Done')}</SessionRecapHeading>
                <SessionRecapDoneList items={summary.done} />
              </>
            ) : null}
            {summary.problems?.length ? (
              <>
                <SessionRecapHeading>
                  {t('fleet.sessionRecap.problems', 'Problems')}
                </SessionRecapHeading>
                <SessionRecapProblemList items={summary.problems} />
              </>
            ) : null}
            {summary.now && facts.working ? (
              <>
                <SessionRecapHeading>{t('fleet.sessionRecap.now', 'Now')}</SessionRecapHeading>
                <div className="text-[12.5px]">{summary.now}</div>
              </>
            ) : null}
          </>
        ) : (
          <div className="mt-1 text-[12.5px] text-muted-foreground">
            {t(
              'fleet.sessionRecap.noSummary',
              'No summary yet. One is written when a turn ends, or click Write summary.'
            )}
          </div>
        )}
        <SessionRecapFooter {...footer} />
      </div>
      <div className="min-w-0">
        <SessionRecapHeading>
          {t('fleet.sessionRecap.filesChanged', 'Files changed')}
          {facts.partial ? ` · ${t('fleet.sessionRecap.partial', 'loaded part only')}` : ''}
        </SessionRecapHeading>
        {facts.files.length ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {facts.files.slice(0, FILE_LIMIT).map((file) => (
              <SessionRecapFileRow key={file.path} file={file} facts={facts} root={root} />
            ))}
          </ul>
        ) : (
          <div className="text-[12px] text-muted-foreground">
            {t('fleet.sessionRecap.noFiles', 'No files changed yet.')}
          </div>
        )}
        {facts.files.length > FILE_LIMIT ? (
          <ShowAll
            label={t('fleet.sessionRecap.showAllFiles', 'Show all {{count}} files', {
              count: facts.files.length
            })}
            onClick={onShowAll && (() => onShowAll('files'))}
          />
        ) : null}
        <SessionRecapHeading>{t('fleet.sessionRecap.agentsHeading', 'Agents')}</SessionRecapHeading>
        <AgentList facts={facts} onShowAll={onShowAll && (() => onShowAll('agents'))} />
      </div>
    </div>
  )
}
