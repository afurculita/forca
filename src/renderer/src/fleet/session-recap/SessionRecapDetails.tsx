// Forca fork: the open recap strip: summary on the left, files and agents on the right.
import type React from 'react'
import { useNativeChatChangedFileOpen } from '@/components/native-chat/files/use-native-chat-changed-file-open'
import { useNativeChatFileOpen } from '@/components/native-chat/links/actions/native-chat-link-click-context'
import { useTranslate } from '@/i18n/use-translate'
import {
  sessionRecapAgentColor,
  sessionRecapShownPath
} from '../../../../shared/fleet/session-recap/session-recap-text'
import type {
  SessionRecapFacts,
  SessionRecapFile,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import {
  SessionRecapAgentDot,
  SessionRecapDoneList,
  SessionRecapHeading,
  SessionRecapLineCounts,
  SessionRecapNeedsYou
} from './SessionRecapParts'
import { SessionRecapFooter, type SessionRecapFooterProps } from './SessionRecapFooter'

const FILE_LIMIT = 30

function FileRow({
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
        <span className="min-w-0 flex-1 truncate font-mono">
          <span className="text-muted-foreground">{shown.slice(0, slash + 1)}</span>
          <span className={file.deleted ? 'line-through' : undefined}>
            {shown.slice(slash + 1)}
          </span>
        </span>
        <SessionRecapLineCounts added={file.added} removed={file.removed} />
      </button>
    </li>
  )
}

function AgentList({ facts }: { facts: SessionRecapFacts }): React.JSX.Element {
  const t = useTranslate()
  const state = {
    working: t('fleet.sessionRecap.stateWorking', 'running'),
    idle: t('fleet.sessionRecap.stateIdle', 'waiting'),
    done: t('fleet.sessionRecap.stateDone', 'done'),
    failed: t('fleet.sessionRecap.stateFailed', 'failed'),
    stopped: t('fleet.sessionRecap.stateStopped', 'stopped')
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      <li className="flex items-center gap-1.5 text-[12px]">
        <SessionRecapAgentDot color={1} />
        <b>{t('fleet.sessionRecap.mainAgent', 'Main agent')}</b>
      </li>
      {facts.agents.map((agent) => (
        <li key={agent.id} className="flex gap-1.5 text-[12px]">
          <SessionRecapAgentDot
            color={sessionRecapAgentColor(facts, agent.id)}
            className="mt-1.5"
          />
          <div className="min-w-0">
            <b>{agent.name}</b>{' '}
            <span className="text-muted-foreground">· {state[agent.state]}</span>
            <div className="truncate text-muted-foreground" title={agent.job}>
              {agent.job}
            </div>
            {agent.last && agent.state !== 'working' ? (
              <div className="line-clamp-2" title={agent.last}>
                {agent.last}
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function SessionRecapDetails({
  facts,
  summary,
  footer
}: {
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  footer: SessionRecapFooterProps
}): React.JSX.Element {
  const t = useTranslate()
  const root = useNativeChatFileOpen()?.worktreePath ?? null
  return (
    <div className="grid gap-x-5 gap-y-2 px-3.5 pb-3 @[560px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        {summary ? (
          <>
            <div className="mt-1 text-[13.5px] font-semibold leading-snug">{summary.headline}</div>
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
              <FileRow key={file.path} file={file} facts={facts} root={root} />
            ))}
            {facts.files.length > FILE_LIMIT ? (
              <li className="px-1 text-[12px] text-muted-foreground">
                {t('fleet.sessionRecap.moreFiles', '+{{count}} more', {
                  count: facts.files.length - FILE_LIMIT
                })}
              </li>
            ) : null}
          </ul>
        ) : (
          <div className="text-[12px] text-muted-foreground">
            {t('fleet.sessionRecap.noFiles', 'No files changed yet.')}
          </div>
        )}
        <SessionRecapHeading>{t('fleet.sessionRecap.agentsHeading', 'Agents')}</SessionRecapHeading>
        <AgentList facts={facts} />
      </div>
    </div>
  )
}
