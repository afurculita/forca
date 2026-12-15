// Forca fork: the full session recap (fleet/plans/session-recap.md, C): a panel from the right
// with the summary, the agent tree, the changed files and a timeline of the chat.
import { useState } from 'react'
import type React from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type {
  SessionRecapFacts,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import {
  SessionRecapDoneList,
  SessionRecapHeading,
  SessionRecapGoal,
  SessionRecapNeedsYou,
  SessionRecapProblemList
} from './SessionRecapParts'
import { SessionRecapFooter, type SessionRecapFooterProps } from './SessionRecapFooter'
import { SessionRecapAgentTree } from './SessionRecapAgentTree'
import { SessionRecapFilesTab } from './SessionRecapFilesTab'
import { SessionRecapTimeline } from './SessionRecapTimeline'

export type SessionRecapPanelTab = 'summary' | 'agents' | 'files' | 'timeline'

function SummaryTab({
  facts,
  summary,
  footer
}: {
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  footer: SessionRecapFooterProps
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col gap-1">
      {summary ? (
        <>
          <div className="text-[14px] font-semibold leading-snug">{summary.headline}</div>
          {summary.goal ? <SessionRecapGoal text={summary.goal} /> : null}
          {summary.needsYou ? <SessionRecapNeedsYou text={summary.needsYou} /> : null}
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
        <div className="text-[12.5px] text-muted-foreground">
          {t(
            'fleet.sessionRecap.noSummary',
            'No summary yet. One is written when a turn ends, or click Write summary.'
          )}
        </div>
      )}
      <SessionRecapFooter {...footer} />
    </div>
  )
}

export function SessionRecapPanel({
  open,
  onOpenChange,
  initialTab,
  title,
  facts,
  summary,
  messages,
  footer
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab: SessionRecapPanelTab
  title: string
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  messages: readonly NativeChatMessage[]
  footer: SessionRecapFooterProps
}): React.JSX.Element {
  const t = useTranslate()
  const [tab, setTab] = useState<string>(initialTab)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[min(560px,92vw)]">
        <SheetHeader>
          <SheetTitle>
            <span className="line-clamp-2">{title}</span>
          </SheetTitle>
          <SheetDescription>
            {t('fleet.sessionRecap.panelDescription', 'What this chat and its subagents did.')}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
          <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1">
            <TabsList>
              <TabsTrigger value="summary">
                {t('fleet.sessionRecap.tabSummary', 'Summary')}
              </TabsTrigger>
              <TabsTrigger value="agents">
                {t('fleet.sessionRecap.tabAgents', 'Agents')} ({facts.agents.length + 1})
              </TabsTrigger>
              <TabsTrigger value="files">
                {t('fleet.sessionRecap.tabFiles', 'Files')} ({facts.files.length})
              </TabsTrigger>
              <TabsTrigger value="timeline">
                {t('fleet.sessionRecap.tabTimeline', 'Timeline')}
              </TabsTrigger>
            </TabsList>
            <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto pt-3">
              <TabsContent value="summary">
                <SummaryTab
                  facts={facts}
                  summary={summary}
                  footer={{ ...footer, onOpenPanel: undefined }}
                />
              </TabsContent>
              <TabsContent value="agents">
                <SessionRecapAgentTree facts={facts} />
              </TabsContent>
              <TabsContent value="files">
                <SessionRecapFilesTab facts={facts} />
              </TabsContent>
              <TabsContent value="timeline">
                {tab === 'timeline' ? (
                  <SessionRecapTimeline facts={facts} messages={messages} />
                ) : null}
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  )
}
