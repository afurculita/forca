// Forca fork: the first fact waiting for the person's OK, with Keep and Drop right there.
import { CircleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { memorySettingsRpc } from '@/components/settings/memory/memory-settings-rpc'
import type { AgentMemoryInboxEntry } from '../../../../shared/agent-memory/agent-memory-inbox'
import { memoryChange } from './memory-page-actions'
import { memoryFactBody } from './memory-page-shelves'

export function MemoryInboxBanner({
  entries,
  onSeeAll,
  refresh
}: {
  entries: readonly AgentMemoryInboxEntry[]
  onSeeAll: () => void
  refresh: () => Promise<void>
}): React.JSX.Element | null {
  const t = useTranslate()
  const first = entries[0]
  if (!first) {
    return null
  }
  const resolve = (action: 'keep' | 'drop'): void => {
    void memoryChange(() => memorySettingsRpc.resolveInbox(action, [first.number]), refresh)
  }
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[color-mix(in_srgb,var(--status-warning)_35%,transparent)] bg-[color-mix(in_srgb,var(--status-warning)_10%,transparent)] px-3 py-2.5 text-[13px]">
      <CircleAlert className="size-4 shrink-0 text-[var(--status-warning)]" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">
          {t('fleet.memoryPage.inboxWaiting', '{{count}} fact waits for your OK.', {
            count: entries.length
          })}
        </span>{' '}
        “{memoryFactBody(first.text, {}).text}”
        {first.source ? (
          <span className="text-xs text-muted-foreground">
            {' '}
            · {t('fleet.memoryPage.from', 'from {{source}}', { source: first.source })}
          </span>
        ) : null}
        {entries.length > 1 ? (
          <button type="button" onClick={onSeeAll} className="ml-2 text-xs underline">
            {t('fleet.memoryPage.inboxAll', 'See all {{count}}', { count: entries.length })}
          </button>
        ) : null}
      </p>
      <Button size="sm" variant="outline" onClick={() => resolve('drop')}>
        {t('fleet.memoryPage.drop', 'Drop')}
      </Button>
      <Button size="sm" onClick={() => resolve('keep')}>
        {t('fleet.memoryPage.keep', 'Keep')}
      </Button>
    </div>
  )
}
