// The memory's history rows, each saying who changed what and where ("Claude, in your memory").
import { useCallback } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { memorySettingsRpc } from '@/components/settings/memory/memory-settings-rpc'

export function useMemoryHistory(labels: ReadonlyMap<string, string>) {
  const t = useTranslate()
  const load = useCallback(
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
  return { load, undo }
}
