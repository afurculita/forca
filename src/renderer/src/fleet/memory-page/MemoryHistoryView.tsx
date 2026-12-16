// Forca fork: every change to the memory as a timeline by day, newest first: what was added (+) or
// removed (−), where, by whom, with Undo.
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { parseBotMemoryFacts } from '../../../../shared/bot-memory-lines'
import { splitAgentMemoryTopic } from '../../../../shared/agent-memory/agent-memory-topics'
import type { AgentMemoryHistoryRowView } from '../../../../shared/agent-memory/agent-memory-overview-types'
import { memorySettingsRpc } from '@/components/settings/memory/memory-settings-rpc'
import { memoryChange } from './memory-page-actions'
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
  const reload = useCallback(async () => setRows(await load()), [load])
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
                className="grid grid-cols-[22px_1fr_auto] items-start gap-2.5 rounded-lg px-1.5 py-2 hover:bg-accent/40"
              >
                <div className="flex flex-col gap-1">
                  {lines.map((line) => (
                    <span
                      key={`${line.sign}${line.text}`}
                      className={cn(
                        'grid size-[22px] place-items-center rounded-full text-xs font-bold',
                        line.sign === '+'
                          ? 'bg-[color-mix(in_srgb,var(--status-success)_18%,transparent)] text-[var(--status-success)]'
                          : 'bg-[color-mix(in_srgb,var(--destructive)_18%,transparent)] text-[var(--destructive)]'
                      )}
                    >
                      {line.sign}
                    </span>
                  ))}
                </div>
                <div className="min-w-0 text-[13px]">
                  {lines.map((line) => (
                    <p
                      key={`${line.sign}${line.text}`}
                      className={cn(
                        'leading-[22px]',
                        line.sign === '−' && 'line-through opacity-70'
                      )}
                    >
                      {line.text}
                    </p>
                  ))}
                  <p className="text-xs text-muted-foreground">{[scope, who, time].join(' · ')}</p>
                </div>
                {row.undoable && row.by.kind !== 'undo' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void memoryChange(async () => {
                        await memorySettingsRpc.undo(row.id)
                        await reload()
                      }, refresh)
                    }
                  >
                    {t('fleet.memoryPage.undo', 'Undo')}
                  </Button>
                ) : (
                  <span />
                )}
              </div>
            )
          })}
        </section>
      ))}
    </>
  )
}
