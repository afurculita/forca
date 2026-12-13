// Facts waiting for the person's yes, grouped by the memory they would join: Keep or Drop each, or
// a whole group at once (an import can bring hundreds).
import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryInboxEntry } from '../../../../../shared/agent-memory/agent-memory-inbox'
import { memoryErrorMessage, memorySettingsRpc } from './memory-settings-rpc'

const PAGE = 40

type Group = { key: string; label: string; entries: AgentMemoryInboxEntry[] }

function groupsOf(
  entries: readonly AgentMemoryInboxEntry[],
  labels: ReadonlyMap<string, string>
): Group[] {
  const groups = new Map<string, Group>()
  for (const entry of entries) {
    const group = groups.get(entry.scopeKey) ?? {
      key: entry.scopeKey,
      label: labels.get(entry.scopeKey) ?? entry.scopeKey,
      entries: []
    }
    group.entries.push(entry)
    groups.set(entry.scopeKey, group)
  }
  return [...groups.values()]
}

function InboxGroup({
  group,
  busy,
  resolve
}: {
  group: Group
  busy: boolean
  resolve: (action: 'keep' | 'drop', entries: readonly AgentMemoryInboxEntry[]) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [shown, setShown] = useState(PAGE)
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-medium">
          {group.label}
          <span className="ml-2 text-xs font-normal text-muted-foreground tabular-nums">
            {group.entries.length}
          </span>
        </h4>
        <div className="flex gap-1.5">
          <Button
            size="xs"
            variant="outline"
            disabled={busy}
            onClick={() => resolve('keep', group.entries)}
          >
            {t('settings.memory.inbox.keepAll', 'Keep all')}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            disabled={busy}
            onClick={() => resolve('drop', group.entries)}
          >
            {t('settings.memory.inbox.dropAll', 'Drop all')}
          </Button>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {group.entries.slice(0, shown).map((entry) => (
          <li key={entry.number} className="flex items-start gap-3 px-3 py-2 text-sm">
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <p>{entry.text}</p>
              <p className="text-xs text-muted-foreground">
                {[entry.date, entry.source].filter(Boolean).join(' · ')}
              </p>
            </div>
            <Button
              size="icon-xs"
              variant="ghost"
              disabled={busy}
              aria-label={t('settings.memory.inbox.keep', 'Keep')}
              onClick={() => resolve('keep', [entry])}
            >
              <Check />
            </Button>
            <Button
              size="icon-xs"
              variant="ghost"
              disabled={busy}
              aria-label={t('settings.memory.inbox.drop', 'Drop')}
              onClick={() => resolve('drop', [entry])}
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
      {group.entries.length > shown ? (
        <Button size="xs" variant="ghost" onClick={() => setShown((count) => count + PAGE)}>
          {t('settings.memory.inbox.showMore', 'Show {{count}} more', {
            count: Math.min(PAGE, group.entries.length - shown)
          })}
        </Button>
      ) : null}
    </section>
  )
}

export function MemoryInboxList({
  entries,
  labels,
  onChanged
}: {
  entries: readonly AgentMemoryInboxEntry[]
  labels: ReadonlyMap<string, string>
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState(false)

  const run = (change: () => Promise<string | null>): void => {
    setBusy(true)
    change()
      .then(
        (message) => {
          if (message) {
            toast.success(message)
          }
        },
        (error: unknown) => {
          toast.error(memoryErrorMessage(error))
        }
      )
      .finally(() => {
        setBusy(false)
        void onChanged()
      })
  }

  const resolve = (action: 'keep' | 'drop', picked: readonly AgentMemoryInboxEntry[]): void =>
    run(async () => {
      const result = await memorySettingsRpc.resolveInbox(
        action,
        picked.map((entry) => entry.number)
      )
      return result.refused.length > 0
        ? t(
            'settings.memory.inbox.refused',
            '{{count}} not kept: already saved, or too close to a saved fact.',
            { count: result.refused.length }
          )
        : null
    })

  const importAll = (): void =>
    run(async () => {
      const result = await memorySettingsRpc.importAll()
      return t(
        'settings.memory.inbox.importedAll',
        '{{queued}} facts from other agents wait here; {{skipped}} repeated one already saved or waiting, or were too long.',
        { queued: result.queued, skipped: result.skipped }
      )
    })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {entries.length === 0
            ? t('settings.memory.inbox.empty', 'Nothing is waiting for your yes.')
            : t(
                'settings.memory.inbox.intro',
                'Rules, preferences and decisions an agent saved without you typing them, and imported facts. Nothing here reaches an agent until you keep it.'
              )}
        </p>
        <Button size="xs" variant="outline" disabled={busy} onClick={importAll}>
          {t('settings.memory.inbox.importAll', "Import other agents' memory")}
        </Button>
      </div>
      {groupsOf(entries, labels).map((group) => (
        <InboxGroup key={group.key} group={group} busy={busy} resolve={resolve} />
      ))}
    </div>
  )
}
