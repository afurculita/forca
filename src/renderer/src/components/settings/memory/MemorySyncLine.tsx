// Settings → Memory's sync: the private git repo this memory shares with the person's other
// machines, when it last synced, and which machine runs the nightly review.
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { AgentMemorySyncStatus } from '../../../../../shared/agent-memory/agent-memory-overview-types'
import { memoryErrorMessage, memorySettingsRpc } from './memory-settings-rpc'

export function MemorySyncLine({
  status,
  onChanged
}: {
  status: AgentMemorySyncStatus
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const [remote, setRemote] = useState('')
  const [busy, setBusy] = useState(false)

  const run = (params: Parameters<typeof memorySettingsRpc.sync>[0]): void => {
    setBusy(true)
    memorySettingsRpc
      .sync(params)
      .then(
        (next) => {
          if (next.lastError) {
            toast.error(next.lastError)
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

  if (!status.remote) {
    return (
      <form
        className="flex items-center gap-2 text-xs text-muted-foreground"
        onSubmit={(event) => {
          event.preventDefault()
          if (remote.trim()) {
            run({ remote: remote.trim() })
          }
        }}
      >
        <span className="shrink-0">
          {t('settings.memory.sync.off', 'Sync with your other machines:')}
        </span>
        <Input
          value={remote}
          onChange={(event) => setRemote(event.target.value)}
          placeholder={t(
            'settings.memory.sync.placeholder',
            'git@github.com:you/private-memory.git'
          )}
          className="h-7"
          aria-label={t('settings.memory.sync.remote', 'Private git repo')}
        />
        <Button size="xs" variant="outline" type="submit" disabled={busy || !remote.trim()}>
          {t('settings.memory.sync.connect', 'Connect')}
        </Button>
      </form>
    )
  }

  const when = status.lastSyncAt
    ? new Date(status.lastSyncAt).toLocaleString(locale, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : null
  return (
    <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <p>
          {when
            ? t('settings.memory.sync.synced', 'Synced with {{remote}}, {{when}}.', {
                remote: status.remote,
                when
              })
            : t('settings.memory.sync.never', 'Syncs with {{remote}}.', { remote: status.remote })}
        </p>
        {status.lastError ? (
          <p className="text-destructive">
            {t('settings.memory.sync.failed', 'Last sync failed: {{error}}', {
              error: status.lastError
            })}
          </p>
        ) : null}
        <p>
          {status.reflectsHere
            ? t('settings.memory.sync.reviewHere', 'The nightly review runs on this machine.')
            : t('settings.memory.sync.reviewThere', 'The nightly review runs on {{host}}.', {
                host: status.reflectHost ?? ''
              })}
        </p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        {status.reflectsHere ? null : (
          <Button
            size="xs"
            variant="ghost"
            disabled={busy}
            onClick={() => run({ reflectHere: true })}
          >
            {t('settings.memory.sync.reviewHereButton', 'Review here')}
          </Button>
        )}
        <Button size="xs" variant="outline" disabled={busy} onClick={() => run({})}>
          {t('settings.memory.sync.now', 'Sync now')}
        </Button>
        <Button size="xs" variant="ghost" disabled={busy} onClick={() => run({ off: true })}>
          {t('settings.memory.sync.disconnect', 'Stop syncing')}
        </Button>
      </div>
    </div>
  )
}
