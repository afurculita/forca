// Forca fork: facts an agent proposed, waiting for the person's OK, shown where they would land:
// who proposed it, the memory and topic it goes to, the full text, then Keep or Drop.
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { memorySettingsRpc } from '@/components/settings/memory/memory-settings-rpc'
import type { AgentMemoryInboxEntry } from '../../../../shared/agent-memory/agent-memory-inbox'
import { botMemoryLineKind } from '../../../../shared/bot-memory-line-kinds'
import {
  AGENT_MEMORY_PROJECT_TOPICS,
  type AgentMemoryTopic,
  defaultYouTopic,
  projectTopicOf,
  splitAgentMemoryTopic
} from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryChange, useMemoryBusy } from './memory-page-actions'
import { memoryFactBody } from './memory-page-shelves'

function InboxRow({
  entry,
  labels,
  topics,
  refresh
}: {
  entry: AgentMemoryInboxEntry
  labels: ReadonlyMap<string, string>
  topics: readonly AgentMemoryTopic[]
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const { busy, run } = useMemoryBusy()
  const { text, topic: tagged } = splitAgentMemoryTopic(entry.text)
  const you = entry.scopeKey === 'you'
  const topicId = you
    ? (tagged ?? defaultYouTopic(botMemoryLineKind(text).kind))
    : projectTopicOf(text)
  const topicName = [...topics, ...AGENT_MEMORY_PROJECT_TOPICS].find(
    (entry) => entry.id === topicId
  )?.name
  const where = you
    ? t('fleet.memoryPage.you', 'You')
    : (labels.get(entry.scopeKey) ?? entry.scopeKey)
  const body = memoryFactBody(text, {
    rule: t('fleet.memoryPage.kindRule', 'Rule'),
    preference: t('fleet.memoryPage.kindPrefers', 'Prefers'),
    decision: t('fleet.memoryPage.kindDecided', 'Decided')
  })
  const resolve = (action: 'keep' | 'drop'): void => {
    void run(() =>
      memoryChange(() => memorySettingsRpc.resolveInbox(action, [entry.number]), refresh)
    )
  }
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-[13px]">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {entry.source ?? t('fleet.memoryPage.anAgent', 'An agent')}{' '}
          {t('fleet.memoryPage.proposes', 'proposes')}
          <ArrowRight className="size-3" />
          <span className="text-foreground">{where}</span>
          {topicName ? (
            <>
              <ArrowRight className="size-3" />
              <span className="text-foreground">{topicName}</span>
            </>
          ) : null}
        </p>
        <p className="mt-0.5 [overflow-wrap:anywhere]">
          {body.label ? (
            <span className="mr-1.5 rounded border border-border px-1.5 text-[10.5px] text-muted-foreground">
              {body.label}
            </span>
          ) : null}
          {body.text}
        </p>
      </div>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => resolve('drop')}>
        {t('fleet.memoryPage.drop', 'Drop')}
      </Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => resolve('keep')}>
        {t('fleet.memoryPage.keep', 'Keep')}
      </Button>
    </li>
  )
}

/** The proposals for one memory (`scopeKey`), or all of them. */
export function MemoryInboxBanner({
  entries,
  scopeKey,
  labels,
  topics,
  refresh
}: {
  entries: readonly AgentMemoryInboxEntry[]
  scopeKey?: string
  labels: ReadonlyMap<string, string>
  topics: readonly AgentMemoryTopic[]
  refresh: () => Promise<void>
}): React.JSX.Element | null {
  const t = useTranslate()
  const shown = scopeKey ? entries.filter((entry) => entry.scopeKey === scopeKey) : entries
  if (shown.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="size-1.5 rounded-full bg-[var(--status-warning)]" />
        {t('fleet.memoryPage.waiting', 'Waiting for your OK ({{count}})', { count: shown.length })}
      </h2>
      <ul className="flex flex-col gap-1.5">
        {shown.map((entry) => (
          <InboxRow
            key={entry.number}
            entry={entry}
            labels={labels}
            topics={topics}
            refresh={refresh}
          />
        ))}
      </ul>
    </section>
  )
}
