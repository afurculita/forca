// Settings → Memory: the one memory every agent in Orca reads. What it knows (You and each
// project), the inbox waiting for the person's yes, and the history of changes with Undo.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { parseBotMemoryFacts } from '../../../../../shared/bot-memory-lines'
import type { AgentMemoryOverview } from '../../../../../shared/agent-memory/agent-memory-overview-types'
import { BotMemoryHistory } from '../bots/BotMemoryHistory'
import { type BotMemoryEdits, BotMemoryList } from '../bots/BotMemoryList'
import { MemoryInboxList } from './MemoryInboxList'
import { MemoryReflectLine } from './MemoryReflectLine'
import { MemorySyncLine } from './MemorySyncLine'
import { MemoryMcpHint } from './MemoryMcpHint'
import { MemoryLayersSection } from '@/fleet/memory-layers/MemoryLayersSection'
import { memoryErrorMessage, memorySettingsRpc } from './memory-settings-rpc'

function Count({ value }: { value: number }): React.JSX.Element | null {
  return value > 0 ? (
    <span className="ml-1 rounded-full bg-foreground/[0.08] px-1.5 py-px text-3xs font-medium text-muted-foreground tabular-nums">
      {value}
    </span>
  ) : null
}

/** A forget or replace that matched no single line says so, as the list's error. */
async function matched(call: Promise<unknown>): Promise<void> {
  const result = await call
  if (typeof result === 'object' && result && 'status' in result && result.status !== 'done') {
    throw new Error('That line changed meanwhile. Look again and retry.')
  }
}

export function MemorySettingsPane(): React.JSX.Element {
  const t = useTranslate()
  const [overview, setOverview] = useState<AgentMemoryOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scopeKey, setScopeKey] = useState('you')

  const refresh = useCallback(async () => {
    try {
      setOverview(await memorySettingsRpc.overview())
      setError(null)
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [refresh])

  const labels = useMemo(
    () => new Map((overview?.scopes ?? []).map((scope) => [scope.key, scope.label])),
    [overview]
  )
  const scope = overview?.scopes.find((candidate) => candidate.key === scopeKey)
  const edits: BotMemoryEdits = useMemo(
    () => ({
      add: async (text) => {
        await memorySettingsRpc.add(scopeKey, text)
      },
      reword: (fact, text) => matched(memorySettingsRpc.replace(scopeKey, fact, text)),
      forget: (fact) => matched(memorySettingsRpc.forget(scopeKey, fact))
    }),
    [scopeKey]
  )
  const loadHistory = useCallback(
    async () =>
      (await memorySettingsRpc.history()).map((row) => {
        const who =
          row.by.kind === 'undo'
            ? t('settings.memory.history.undo', 'Undo')
            : (row.author ?? t('settings.memory.history.you', 'You'))
        const scope =
          row.scope === 'you'
            ? t('settings.memory.history.yourMemory', 'your memory')
            : (labels.get(row.scope) ?? row.scope)
        return {
          ...row,
          author: t('settings.memory.history.author', '{{who}}, in {{scope}}', { who, scope })
        }
      }),
    [labels, t]
  )
  const undo = useCallback(async (id: string) => {
    await memorySettingsRpc.undo(id)
    return true
  }, [])

  if (!overview) {
    return (
      <p className="text-sm text-muted-foreground">
        {error ?? t('settings.memory.loading', 'Reading the memory…')}
      </p>
    )
  }
  const version = overview.scopes.map((entry) => entry.text).join('\n')
  return (
    <div className="flex flex-col gap-3">
      <MemoryReflectLine last={overview.reflect} onChanged={refresh} />
      <MemorySyncLine status={overview.sync} onChanged={refresh} />
      <MemoryMcpHint />
      {/* Forca fork: outside memory layers (Mem0, Graphiti and others). */}
      <MemoryLayersSection />
      <Tabs defaultValue="memory">
        <TabsList size="sm" className="w-full">
          <TabsTrigger value="memory">
            {t('settings.memory.tabs.memory', 'What it knows')}
          </TabsTrigger>
          <TabsTrigger value="inbox">
            {t('settings.memory.tabs.inbox', 'Inbox')}
            <Count value={overview.inbox.length} />
          </TabsTrigger>
          <TabsTrigger value="history">{t('settings.memory.tabs.history', 'History')}</TabsTrigger>
        </TabsList>
        <TabsContent value="memory" className="mt-1">
          <div className="flex flex-col gap-3.5">
            <Select value={scopeKey} onValueChange={setScopeKey}>
              <SelectTrigger
                size="sm"
                className="w-fit min-w-[200px] max-w-full"
                aria-label={t('settings.memory.scope', 'Memory')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {overview.scopes.map((entry) => (
                  <SelectItem key={entry.key} value={entry.key}>
                    {`${entry.label} (${parseBotMemoryFacts(entry.text).length})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {scopeKey === 'you'
                ? t(
                    'settings.memory.youHint',
                    'Your preferences and rules. Every agent reads them in every project.'
                  )
                : t(
                    'settings.memory.projectHint',
                    "This repo's decisions, lessons and facts. Agents read them when they work in it."
                  )}
            </p>
            <BotMemoryList file={{ disk: scope?.text ?? '', refresh }} edits={edits} />
          </div>
        </TabsContent>
        <TabsContent value="inbox" className="mt-1">
          <MemoryInboxList entries={overview.inbox} labels={labels} onChanged={refresh} />
        </TabsContent>
        <TabsContent value="history" className="mt-1">
          <BotMemoryHistory load={loadHistory} undo={undo} version={version} onChanged={refresh} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
