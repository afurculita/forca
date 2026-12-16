// Forca fork: every change to the memory as a timeline by day, newest first: what was added (+) or
// removed (−), where, by whom, with Undo.
import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { parseBotMemoryFacts } from '../../../../shared/bot-memory-lines'
import { splitAgentMemoryTopic } from '../../../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryHistoryRowView } from '../../../../shared/agent-memory/agent-memory-overview-types'
import {
  memoryErrorMessage,
  memorySettingsRpc
} from '@/components/settings/memory/memory-settings-rpc'
import { memoryChange, useMemoryBusy } from './memory-page-actions'
import { memoryFactBody } from './memory-page-shelves'

const factOf = (line: string): string =>
  memoryFactBody(splitAgentMemoryTopic(parseBotMemoryFacts(line)[0]?.text ?? line.trim()).text, {})
    .text

export function MemoryHistoryView({
  labels,
  version,
  refresh,
  load = memorySettingsRpc.history
}: {
  labels: ReadonlyMap<string, string>
  /** Changes when the memory does, so the timeline reloads. */
  version: string
  refresh: () => Promise<void>
  load?: () => Promise<AgentMemoryHistoryRowView[]>
}): React.JSX.Element {
  const t = useTranslate()
  const [rows, setRows] = useState<AgentMemoryHistoryRowView[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useMemoryBusy()
  const reload = useCallback(async () => {
    try {
      setRows(await load())
      setError(null)
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }, [load])
  useEffect(() => {
    void reload()
  }, [reload, version])

  const dayOf = (at: number): string => {
    const day = new Date(at)
    const today = new Date()
    const yesterday = new Date(today.getTime() - 86_400_000)
    return day.toDateString() === today.toDateString()
      ? t('fleet.memoryPage.today', 'Today')
      : day.toDateString() === yesterday.toDateString()
        ? t('fleet.memoryPage.yesterday', 'Yesterday')
        : day.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
  }
  const days = new Map<string, AgentMemoryHistoryRowView[]>()
  for (const row of rows ?? []) {
    const day = dayOf(row.at)
    days.set(day, [...(days.get(day) ?? []), row])
  }

  return (
    <>
      <header className="mb-2">
        <h1 className="text-[21px] font-semibold tracking-tight">
          {t('fleet.memoryPage.history', 'History')}
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {t(
            'fleet.memoryPage.historyAbout',
            'Every change any agent or you made. Undo any of them.'
          )}
        </p>
      </header>
      {error ? (
        <div
          role="alert"
          className="my-3 flex items-center gap-3 rounded-lg border border-destructive/40 px-3 py-2 text-[13px] text-destructive"
        >
          <span className="min-w-0 flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={() => void reload()}>
            {t('fleet.memoryPage.retry', 'Try again')}
          </Button>
        </div>
      ) : null}
      {rows === null && !error ? (
        <p className="text-sm text-muted-foreground">
          {t('fleet.memoryPage.historyLoading', 'Reading the history…')}
        </p>
      ) : null}
      {rows && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('fleet.memoryPage.historyEmpty', 'No changes yet.')}
        </p>
      ) : null}
      {[...days].map(([day, dayRows]) => (
        <section key={day}>
          <h2 className="mt-4 mb-1.5 text-[11px] tracking-wider text-muted-foreground uppercase">
            {day}
          </h2>
          {dayRows.map((row) => {
            const scope =
              row.scope === 'you'
                ? t('fleet.memoryPage.you', 'You')
                : (labels.get(row.scope) ?? row.scope)
            const who =
              row.by.kind === 'undo'
                ? t('fleet.memoryPage.undoBy', 'Undo')
                : (row.author ?? t('fleet.memoryPage.byYou', 'you'))
            const time = new Date(row.at).toLocaleTimeString(undefined, {
              hour: '2-digit',
              minute: '2-digit'
            })
            const lines = [
              ...row.change.added.map((line) => ({ sign: '+', text: factOf(line.line) })),
              ...row.change.removed.map((line) => ({ sign: '−', text: factOf(line.line) }))
            ]
            return (
              <div
                key={row.id}
                className="flex items-start gap-2.5 rounded-lg px-1.5 py-2 hover:bg-accent/40"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1 text-[13px]">
                  {lines.map((line) => (
                    <p key={`${line.sign}${line.text}`} className="flex items-start gap-2.5">
                      <span
                        aria-label={
                          line.sign === '+'
                            ? t('fleet.memoryPage.added', 'Added')
                            : t('fleet.memoryPage.removed', 'Removed')
                        }
                        className={cn(
                          'grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold',
                          line.sign === '+'
                            ? 'bg-[color-mix(in_srgb,var(--status-success)_18%,transparent)] text-[var(--status-success)]'
                            : 'bg-[color-mix(in_srgb,var(--destructive)_18%,transparent)] text-[var(--destructive)]'
                        )}
                      >
                        {line.sign}
                      </span>
                      <span
                        className={cn(
                          'min-w-0 leading-5 [overflow-wrap:anywhere]',
                          line.sign === '−' && 'line-through opacity-70'
                        )}
                      >
                        {line.text}
                      </span>
                    </p>
                  ))}
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-[30px] text-xs text-muted-foreground">
                    {row.newTopic ? (
                      <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-px text-foreground">
                        <Plus className="size-3" aria-hidden />
                        {t('fleet.memoryPage.newTopicLabel', 'New topic: {{name}}', {
                          name: row.newTopic.name
                        })}
                      </span>
                    ) : null}
                    <span>{[scope, who, time].join(' · ')}</span>
                  </p>
                </div>
                {row.undoable && row.by.kind !== 'undo' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const undone = await memoryChange(async () => {
                          await memorySettingsRpc.undo(row.id)
                          await reload()
                        }, refresh)
                        setError(undone.ok ? null : undone.error)
                      })
                    }
                  >
                    {t('fleet.memoryPage.undo', 'Undo')}
                  </Button>
                ) : null}
              </div>
            )
          })}
        </section>
      ))}
    </>
  )
}
