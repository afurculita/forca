// The nightly review's one line at the top of Settings → Memory, with "Review now".
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryOverview } from '../../../../../shared/agent-memory/agent-memory-overview-types'
import { memoryErrorMessage, memorySettingsRpc } from './memory-settings-rpc'

export function MemoryReflectLine({
  last,
  onChanged
}: {
  last: AgentMemoryOverview['reflect']
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const [busy, setBusy] = useState(false)

  const reviewNow = (): void => {
    setBusy(true)
    memorySettingsRpc
      .reflect()
      .then(
        (result) => {
          toast.success(
            t('settings.memory.reflect.done', 'Read {{chats}} conversations. {{summary}}', {
              chats: result.chats,
              summary: result.summary
            })
          )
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

  return (
    <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <p>
          {last
            ? t('settings.memory.reflect.last', 'Last review, {{when}}: {{summary}}', {
                when: new Date(last.at).toLocaleString(locale, {
                  dateStyle: 'medium',
                  timeStyle: 'short'
                }),
                summary: last.summary
              })
            : t(
                'settings.memory.reflect.none',
                "Every night after 3 AM, Orca reviews the day's conversations with every agent and updates this memory."
              )}
        </p>
        {last?.failed.map((line) => (
          <p key={line}>
            {t('settings.memory.reflect.failed', 'Not reviewed: {{line}}', { line })}
          </p>
        ))}
      </div>
      <Button size="xs" variant="outline" disabled={busy} onClick={reviewNow}>
        {busy
          ? t('settings.memory.reflect.busy', 'Reviewing…')
          : t('settings.memory.reflect.now', 'Review now')}
      </Button>
    </div>
  )
}
