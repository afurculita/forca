// Forca fork: the session recap bar at the bottom of a chat, above the composer
// (fleet/plans/session-recap.md, A). Closed it is one line: state, what it does now, files and
// subagents. Open it adds the summary. "Full recap" opens the panel with the summary and worklog.
// "Recap now" writes a recap row into the chat on request.
import { useCallback, useMemo, useRef, useState } from 'react'
import type React from 'react'
import { ChevronDown, History, PanelRightOpen } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useNativeChatFileOpen } from '@/components/native-chat/links/actions/native-chat-link-click-context'
import {
  sessionRecapMarkdown,
  sessionRecapState
} from '../../../../shared/fleet/session-recap/session-recap-text'
import type {
  SessionRecapAwayMinutes,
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
import { SessionRecapAwayStatus } from './SessionRecapAwayStatus'
import { useSessionRecapPanelRequests } from './session-recap-panel-request'
import { useSessionRecapAway } from './use-session-recap-away'
import { useSessionRecapNow } from './use-session-recap-now'
import { useAskAgentRecap, type SessionRecapSideChat } from './use-ask-agent-recap'
import type { SessionRecapFooterProps } from './SessionRecapFooter'
import { useChatWork } from './use-chat-work'
import { ChatWorkLines } from './ChatWorkLines'
import { fleetTrackersClient } from '../trackers/fleet-trackers-client'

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
  agent: string
  /** The chat's side chat (`/btw`); absent where Orca cannot copy this chat. */
  sideChat?: SessionRecapSideChat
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
  const workClient = useMemo(() => fleetTrackersClient(props.target), [props.target])
  const root = useNativeChatFileOpen()?.worktreePath ?? null
  const [open, setOpen] = useState(readOpen)
  // `root`: the chat pane the full recap covers, found when it opens.
  const [panel, setPanel] = useState<{
    open: boolean
    tab: SessionRecapPanelTab
    root: HTMLElement | null
  }>({ open: false, tab: 'summary', root: null })
  const away = useSessionRecapAway({
    sessionId: props.sessionId,
    messages: props.messages,
    visible: props.visible,
    config: recap.config,
    client: recap.client
  })
  const recapNow = useSessionRecapNow({
    sessionId: props.sessionId,
    messages: props.messages,
    client: recap.client
  })
  const askAgent = useAskAgentRecap(props.agent, props.sideChat)
  // A recap row in the chat opens this chat's panel.
  const anchor = useRef<HTMLDivElement | null>(null)
  const openPanel = (tab: SessionRecapPanelTab): void =>
    setPanel({
      open: true,
      tab,
      root: anchor.current?.closest<HTMLElement>('[data-native-chat-root]') ?? null
    })
  useSessionRecapPanelRequests(anchor, openPanel)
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
    byChat: props.agent === 'claude',
    markdown,
    onOpenPanel: () => openPanel('summary'),
    recapNow: { run: () => void recapNow.run(), blocked: recapNow.blocked },
    askAgent,
    ...(recap.config
      ? {
          awayMinutes: recap.config.awayMinutes,
          setAwayMinutes: (awayMinutes: SessionRecapAwayMinutes) =>
            recap.updateConfig({ awayMinutes })
        }
      : {})
  }
  return (
    <>
      {recapNow.writing || recapNow.error ? (
        <SessionRecapAwayStatus away={recapNow} asked />
      ) : away ? (
        <SessionRecapAwayStatus away={away} />
      ) : null}
      <SessionRecapStripView
        anchorRef={anchor}
        facts={facts}
        summary={summary}
        waitingOnUser={props.waitingOnUser}
        open={open}
        onToggle={toggle}
        footer={footer}
        onShowAll={openPanel}
        recapNow={footer.recapNow}
        work={work.length ? <ChatWorkLines goals={work} inset client={workClient} /> : null}
      />
      {panel.open ? (
        <SessionRecapPanel
          container={panel.root}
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
  anchorRef,
  facts,
  summary,
  waitingOnUser,
  open,
  onToggle,
  footer,
  onShowAll,
  recapNow,
  work
}: {
  /** The bar's root element: recap rows in the same chat pane reach it through events. */
  anchorRef?: React.Ref<HTMLDivElement>
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  waitingOnUser: boolean
  open: boolean
  onToggle: () => void
  footer: SessionRecapFooterProps
  onShowAll?: (tab: SessionRecapPanelTab) => void
  recapNow?: SessionRecapFooterProps['recapNow']
  /** The goals this chat worked on, one line each, under the strip's own line. */
  work?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const state = sessionRecapState(facts, waitingOnUser)
  const line = useHeadLine(facts, summary, waitingOnUser)
  return (
    <div
      ref={anchorRef}
      data-forca-session-recap
      // mt-2: the dock cards above (command cards, worker cards) end flush; this keeps the shared gap.
      className="@container mt-2 shrink-0 border-t border-border bg-card/60 text-card-foreground"
    >
      {/* Open, the details sit above the line, so the line stays next to the composer. */}
      {open ? (
        <SessionRecapDetails
          facts={facts}
          summary={summary}
          footer={footer}
          onShowAll={onShowAll}
        />
      ) : null}
      {work ? <div className="border-b border-border/50 py-0.5">{work}</div> : null}
      <div className="flex min-w-0 items-center hover:bg-accent/50">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          title={t('fleet.sessionRecap.toggle', 'Show or hide what this chat did')}
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 ps-3.5 pe-1 text-left text-[12.5px]"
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
              !open && 'rotate-180'
            )}
          />
        </button>
        {recapNow ? (
          <Button
            variant="ghost"
            size="icon-xs"
            className="shrink-0"
            disabled={recapNow.blocked !== null}
            title={recapNow.blocked ?? t('fleet.sessionRecap.recapNow', 'Recap now')}
            aria-label={t('fleet.sessionRecap.recapNow', 'Recap now')}
            onClick={recapNow.run}
          >
            <History />
          </Button>
        ) : null}
        {onShowAll ? (
          <Button
            variant="ghost"
            size="icon-xs"
            className="me-2 shrink-0"
            title={t('fleet.sessionRecap.openPanel', 'Open full recap')}
            aria-label={t('fleet.sessionRecap.openPanel', 'Open full recap')}
            onClick={() => onShowAll('summary')}
          >
            <PanelRightOpen />
          </Button>
        ) : null}
      </div>
    </div>
  )
}
