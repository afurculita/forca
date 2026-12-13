import { useState } from 'react'
import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { TrackerStatus } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { TrackerRow } from './TrackerRow'

export function AsanaTrackerRow({
  client,
  status,
  disabled,
  onChanged
}: {
  client: FleetTrackersClient
  status: TrackerStatus | null
  disabled: boolean
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<unknown>): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await action()
      setToken('')
      await onChanged()
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
  }

  const connected = status?.connected === true
  return (
    <TrackerRow
      title="Asana"
      description="Browse and edit tasks in your Asana projects. Uses a personal access token."
    >
      {connected ? (
        <div className="flex items-center gap-3">
          <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-status-success">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span className="truncate">Connected as {status.accountLabel ?? 'Asana user'}</span>
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || busy}
            onClick={() => void run(() => client.asanaDisconnect())}
          >
            Disconnect
          </Button>
        </div>
      ) : (
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void run(() => client.asanaConnect(token))
          }}
        >
          <Input
            type="password"
            autoComplete="off"
            placeholder="Personal access token"
            value={token}
            disabled={disabled || busy}
            onChange={(event) => setToken(event.target.value)}
            className="h-8 flex-1"
          />
          <Button type="submit" size="sm" disabled={disabled || busy || token.trim().length < 8}>
            {busy ? <LoaderCircle className="mr-1.5 size-3.5 animate-spin" /> : null}
            Connect
          </Button>
        </form>
      )}
      {!connected ? (
        <p className="text-[11px] text-muted-foreground/70">
          Make one in Asana: Settings → Apps → Developer apps → Personal access tokens. It is stored
          encrypted on this host.
        </p>
      ) : null}
      {error || status?.error ? (
        <p className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5 shrink-0" />
          {error ?? status?.error}
        </p>
      ) : null}
    </TrackerRow>
  )
}
