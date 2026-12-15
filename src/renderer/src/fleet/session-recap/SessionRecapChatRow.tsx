// Forca fork: a recap as a card in the chat. The host saves it as a row when you come back to a
// chat where work happened, or when you ask for one, so each recap stays in the history.
import type React from 'react'
import { History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { parseSessionRecapChatText } from '../../../../shared/fleet/session-recap/session-recap-chat-row'
import {
  SessionRecapDoneList,
  SessionRecapGoal,
  SessionRecapLineCounts,
  SessionRecapPill,
  SessionRecapProblemList
} from './SessionRecapParts'
import { requestSessionRecapPanel } from './session-recap-panel-request'
import { OrcaMascot } from '../mascot/OrcaMascot'

export function SessionRecapChatRow({ text }: { text: string }): React.JSX.Element {
  const t = useTranslate()
  const row = parseSessionRecapChatText(text)
  if (!row) {
    return <div className="mx-auto w-full whitespace-pre-wrap text-[12.5px]">{text}</div>
  }
  const time = new Date(row.since).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return (
    <div
      data-forca-session-recap-row
      className="my-2 rounded-md border border-border bg-card px-3 py-2 text-[12.5px] text-card-foreground"
    >
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <History className="size-3.5" aria-hidden />
        {row.asked
          ? t('fleet.sessionRecap.rowTitleAsked', 'Recap · since {{time}} · {{count}} prompts', {
              time,
              count: row.prompts
            })
          : t(
              'fleet.sessionRecap.rowTitle',
              'Recap · since you left at {{time}} · {{count}} prompts',
              { time, count: row.prompts }
            )}
      </div>
      {row.headline ? (
        <div className="mt-1 flex items-start gap-2.5">
          {row.done.length ? <OrcaMascot pose="done" size={40} className="mt-0.5" /> : null}
          <div className="min-w-0 flex-1">
            <div className="font-semibold leading-snug">{row.headline}</div>
            {row.goal ? (
              <div className="mt-1">
                <SessionRecapGoal text={row.goal} />
              </div>
            ) : null}
            {row.done.length ? (
              <div className="mt-1.5">
                <SessionRecapDoneList items={row.done} />
              </div>
            ) : null}
            {row.problems?.length ? (
              <div className="mt-1.5">
                <SessionRecapProblemList items={row.problems} />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <SessionRecapPill>
          {t('fleet.sessionRecap.files', '{{count}} files', { count: row.files })}
          {row.files > 0 ? (
            <SessionRecapLineCounts added={row.added} removed={row.removed} />
          ) : null}
        </SessionRecapPill>
        {row.agents > 0 ? (
          <SessionRecapPill>
            {t('fleet.sessionRecap.agents', '{{count}} subagents', { count: row.agents })}
          </SessionRecapPill>
        ) : null}
        <span className="ms-auto flex items-center gap-2.5">
          {row.files > 0 ? (
            <Button
              variant="link"
              size="inlineText"
              onClick={(event) => requestSessionRecapPanel(event.currentTarget, 'files')}
            >
              {t('fleet.sessionRecap.rowShowChanges', 'Show changes')}
            </Button>
          ) : null}
          <Button
            variant="link"
            size="inlineText"
            onClick={(event) => requestSessionRecapPanel(event.currentTarget, 'summary')}
          >
            {t('fleet.sessionRecap.openPanel', 'Open full recap')}
          </Button>
        </span>
      </div>
    </div>
  )
}
