// Forca fork: a recap as a card in the chat. The host saves it as a row when you come back to a
// chat where work happened, or when you ask for one, so each recap stays in the history.
// The card stays short: one headline, the top few results, open problems. The rest lives in the
// full recap panel.
import type React from 'react'
import { History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { parseSessionRecapChatText } from '../../../../shared/fleet/session-recap/session-recap-chat-row'
import {
  SessionRecapDoneList,
  SessionRecapLineCounts,
  SessionRecapProblemList
} from './SessionRecapParts'
import { requestSessionRecapPanel } from './session-recap-panel-request'

/** How many results and problems the card shows; "Open full recap" has them all. */
const DONE_SHOWN = 3
const PROBLEMS_SHOWN = 2

export function SessionRecapChatRow({ text }: { text: string }): React.JSX.Element {
  const t = useTranslate()
  const row = parseSessionRecapChatText(text)
  if (!row) {
    return <div className="mx-auto w-full whitespace-pre-wrap text-[12.5px]">{text}</div>
  }
  const time = new Date(row.since).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const problems = (row.problems ?? []).slice(0, PROBLEMS_SHOWN)
  return (
    <div
      data-forca-session-recap-row
      className="rounded-md border border-border bg-card px-3 py-2 text-[12.5px] text-card-foreground"
    >
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <History className="size-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">
          {row.asked
            ? t('fleet.sessionRecap.rowTitleAsked', 'Recap · since {{time}}', { time })
            : t('fleet.sessionRecap.rowTitle', 'Recap · since you left at {{time}}', { time })}
        </span>
        {row.files > 0 ? (
          <Button
            variant="link"
            size="inlineText"
            className="shrink-0 gap-1 text-[11px]"
            onClick={(event) => requestSessionRecapPanel(event.currentTarget, 'files')}
          >
            {t('fleet.sessionRecap.files', '{{count}} files', { count: row.files })}
            <SessionRecapLineCounts added={row.added} removed={row.removed} />
          </Button>
        ) : null}
        <Button
          variant="link"
          size="inlineText"
          className="shrink-0 text-[11px]"
          onClick={(event) => requestSessionRecapPanel(event.currentTarget, 'summary')}
        >
          {t('fleet.sessionRecap.openPanel', 'Open full recap')}
        </Button>
      </div>
      {row.headline ? <div className="mt-1 leading-snug">{row.headline}</div> : null}
      {row.done.length ? (
        <div className="mt-1.5">
          <SessionRecapDoneList items={row.done} limit={DONE_SHOWN} />
        </div>
      ) : null}
      {problems.length ? (
        <div className="mt-1.5">
          <SessionRecapProblemList items={problems} />
        </div>
      ) : null}
    </div>
  )
}
