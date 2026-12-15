// Forca fork: the person's switch for health, money and family facts. Off, agents are told such facts
// are not kept. On, they are kept on this machine only: never synced, never sent to memory layers.
import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { memoryPageRpc } from './memory-page-rpc'

export function MemoryPrivateSwitch({
  keep,
  onChanged
}: {
  keep: boolean
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [error, setError] = useState<string | null>(null)
  const label = t('settings.memory.privateTitle', 'Keep health, money and family facts')
  const toggle = async (): Promise<void> => {
    try {
      await memoryPageRpc.setPrivate(!keep)
      setError(null)
      await onChanged()
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm">{label}</span>
        <span className="text-xs text-muted-foreground">
          {error ??
            t(
              'settings.memory.privateHint',
              'Only on this Mac. Never synced or sent to memory layers, and agents find them only by search.'
            )}
        </span>
      </div>
      <Switch checked={keep} onCheckedChange={() => void toggle()} aria-label={label} />
    </div>
  )
}
