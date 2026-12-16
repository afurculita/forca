// Settings → Memory: the one memory every agent in Orca reads. Forca fork: what it knows, the
// inbox and history moved to the Memory page; Settings keeps the nightly review and the switch for
// health, money and family facts, with sync, other apps and memory layers folded under Advanced.
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryOverview } from '../../../../../shared/agent-memory/agent-memory-overview-types'
import { MemoryReflectLine } from './MemoryReflectLine'
import { MemorySyncLine } from './MemorySyncLine'
import { MemoryMcpHint } from './MemoryMcpHint'
import { MemoryLayersSection } from '@/fleet/memory-layers/MemoryLayersSection'
import { openMemoryPage } from '@/fleet/memory-page/memory-page-open'
import { MemoryPrivateSwitch } from '@/fleet/memory-page/MemoryPrivateSwitch'
import { memoryErrorMessage, memorySettingsRpc } from './memory-settings-rpc'

export function MemorySettingsPane(): React.JSX.Element {
  const t = useTranslate()
  const [overview, setOverview] = useState<AgentMemoryOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  if (!overview) {
    return (
      <p className="text-sm text-muted-foreground">
        {error ?? t('settings.memory.loading', 'Reading the memory…')}
      </p>
    )
  }
  const inbox = overview.inbox.length
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">
          {inbox > 0
            ? t(
                'settings.memory.openHintInbox',
                'See and change what it knows, by topic. {{count}} facts wait in your inbox.',
                { count: inbox }
              )
            : t('settings.memory.openHint', 'See and change what it knows, by topic.')}
        </p>
        <Button size="sm" variant="outline" onClick={() => openMemoryPage()}>
          {t('settings.memory.open', 'Open Memory')}
        </Button>
      </div>
      <MemoryReflectLine last={overview.reflect} onChanged={refresh} />
      <MemoryPrivateSwitch keep={overview.private.keep} onChanged={refresh} />
      <details>
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground select-none">
          {t('settings.memory.advanced', 'Advanced: sync, other apps, memory layers')}
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          <MemorySyncLine status={overview.sync} onChanged={refresh} />
          <MemoryMcpHint />
          {/* Forca fork: outside memory layers (Mem0, Graphiti and others). */}
          <MemoryLayersSection />
        </div>
      </details>
    </div>
  )
}
