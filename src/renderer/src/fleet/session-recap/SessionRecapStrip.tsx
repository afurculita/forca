// Forca fork: the session recap strip under a chat's header (fleet/plans/session-recap.md, A).
// Closed it is one line: state, what it does now, files and subagents. Open it adds the summary.
import { useCallback, useState } from 'react'
import type React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useNativeChatFileOpen } from '@/components/native-chat/links/actions/native-chat-link-click-context'
import {
  sessionRecapMarkdown,
  sessionRecapState
} from '../../../../shared/fleet/session-recap/session-recap-text'
import type {
  SessionRecapFacts,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { useSessionRecap, type SessionRecapSource } from './use-session-recap'
import {
  SessionRecapAgentsPill,
  SessionRecapFilesPill,
  SessionRecapStateDot
} from './SessionRecapParts'
import { SessionRecapDetails } from './SessionRecapDetails'
import { SessionRecapPanel, type SessionRecapPanelTab } from './SessionRecapPanel'
import { SessionRecapAwayCard } from './SessionRecapAwayCard'
import { useSessionRecapAway } from './use-session-recap-away'
import { useClaudeAwayRecap } from './use-claude-away-recap'
import './session-recap-strip.css'
import type { SessionRecapFooterProps } from './SessionRecapFooter'
import { useChatWork } from './use-chat-work'
import { ChatWorkLines } from './ChatWorkLines'

const OPEN_KEY = 'forca.sessionRecap.open'

function readOpen(): boolean {
  try {
    return window.localStorage.getItem(OPEN_KEY) === '1'
  } catch {
    return false
  }
}

function useHeadLine(
  facts: SessionRecapFacts,
  summary: SessionRecapSummary | null,
  waitingOnUser: boolean
): string {
  const t = useTranslate()
  if (waitingOnUser) {
    return summary?.needsYou
      ? t('fleet.sessionRecap.needsYouLine', 'Needs you: {{text}}', { text: summary.needsYou })
      : t('fleet.sessionRecap.needsYouPlain', 'Needs you: the agent is waiting for an answer')
  }
  if (facts.working) {
    return facts.now ?? t('fleet.sessionRecap.working', 'Working…')
  }
  return summary?.headline ?? t('fleet.sessionRecap.stopped', 'Stopped. Open for the recap.')
}

export type SessionRecapStripProps = SessionRecapSource & {
  /** The agent is waiting on the user: a question, a permission or a form. */
  waitingOnUser: boolean
  title: string
  /** The pane is on screen; time away counts from when it last was. */
  visible: boolean
  /** Sends Claude's /recap when you come back; null for chats that cannot take it. */
  askAwayRecap: (() => void) | null
}

/** Shown once the chat has messages; nothing before the first one. */
export function SessionRecapStrip(props: SessionRecapStripProps): React.JSX.Element | null {
  return props.messages.length > 0 ? <SessionRecapStripBody {...props} /> : null
}

function SessionRecapStripBody(props: SessionRecapStripProps): React.JSX.Element {
  const recap = useSessionRecap(props)
  const { facts, summary } = recap
  const work = useChatWork({
    target: props.target,
    chatId: props.sessionId,
    working: facts.working
  })
  const root = useNativeChatFileOpen()?.worktreePath ?? null
  const [open, setOpen] = useState(readOpen)
  const [panel, setPanel] = useState<{ open: boolean; tab: SessionRecapPanelTab }>({
    open: false,
    tab: 'summary'
  })
  const away = useSessionRecapAway({
    sessionId: props.sessionId,
    messages: props.messages,
    visible: props.visible,
    config: recap.config,
    client: recap.client
  })
  useClaudeAwayRecap({
    awaySince: away?.since ?? null,
    idle: !facts.working && !props.waitingOnUser,
    ask: props.askAwayRecap
  })
  const toggle = (): void => {
    const next = !open
    setOpen(next)
    try {
      window.localStorage.setItem(OPEN_KEY, next ? '1' : '0')
    } catch {
      // Private storage: the choice lasts until the pane closes.
    }
    // Opening a stopped chat with no summary yet writes one, once.
    if (next && !summary && !facts.working) {
      recap.refresh()
    }
  }
  const markdown = useCallback(
    () =>
      sessionRecapMarkdown(
        props.title,
        facts,
        summary,
        root,
        work.map(({ goal, line }) => ({ name: goal.name, line }))
      ),
    [facts, props.title, root, summary, work]
  )
  const footer: SessionRecapFooterProps = {
    ...recap,
    markdown,
    onOpenPanel: () => setPanel({ open: true, tab: 'summary' })
  }
  return (
    <>
      <SessionRecapStripView
        facts={facts}
        summary={summary}
        waitingOnUser={props.waitingOnUser}
        open={open}
        onToggle={toggle}
        footer={footer}
        onShowAll={(tab) => setPanel({ open: true, tab })}
        work={work.length ? <ChatWorkLines goals={work} inset /> : null}
      />
      {away && recap.config ? (
        <SessionRecapAwayCard
          away={away}
          awayMinutes={recap.config.awayMinutes}
          setAwayMinutes={(awayMinutes) => recap.updateConfig({ awayMinutes })}
          onShowChanges={() => setPanel({ open: true, tab: 'files' })}
        />
      ) : null}
      {panel.open ? (
        <SessionRecapPanel
          open
          onOpenChange={(next) => setPanel((current) => ({ ...current, open: next }))}
          initialTab={panel.tab}
          title={props.title}
          facts={facts}
          summary={summary}
          messages={props.messages}
          footer={footer}
        />
      ) : null}
    </>
  )
}

/** The strip itself, with no data loading: the pane and the fixtures both draw it. */
export function SessionRecapStripView({
  facts,
  summary,
  waitingOnUser,
  open,
  onToggle,
  footer,
  onShowAll,
  work
}: {
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  waitingOnUser: boolean
  open: boolean
  onToggle: () => void
  footer: SessionRecapFooterProps
  onShowAll?: (tab: SessionRecapPanelTab) => void
  /** The goals this chat worked on, one line each, under the strip's own line. */
  work?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const state = sessionRecapState(facts, waitingOnUser)
  const line = useHeadLine(facts, summary, waitingOnUser)
  return (
    <div
      data-forca-session-recap
      className="@container shrink-0 border-b border-border bg-card/60 text-card-foreground"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        title={t('fleet.sessionRecap.toggle', 'Show or hide what this chat did')}
        className="flex w-full min-w-0 items-center gap-2 px-3.5 py-1.5 text-left text-[12.5px] hover:bg-accent/50"
      >
        <SessionRecapStateDot state={state} />
        <span className="min-w-0 flex-1 truncate">{line}</span>
        <SessionRecapFilesPill facts={facts} />
        {/* Narrow panes keep the line readable; the open view still lists the agents. */}
        <span className="hidden @[520px]:contents">
          <SessionRecapAgentsPill facts={facts} />
        </span>
        <ChevronDown
          className={cn(
            'size-3.5 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>
      {work ? <div className="border-t border-border/50 py-0.5">{work}</div> : null}
      {open ? (
        <SessionRecapDetails
          facts={facts}
          summary={summary}
          footer={footer}
          onShowAll={onShowAll}
        />
      ) : null}
    </div>
  )
}
