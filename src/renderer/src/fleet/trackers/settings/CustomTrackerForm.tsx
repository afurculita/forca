import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { CustomTrackerConfig } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText } from '../fleet-trackers-client'

type Draft = Omit<CustomTrackerConfig, 'id'> & { id?: string }

function parseEnv(text: string): Record<string, string> {
  const env: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const at = line.indexOf('=')
    if (at > 0) {
      env[line.slice(0, at).trim()] = line.slice(at + 1)
    }
  }
  return env
}

export function CustomTrackerForm({
  initial,
  onSave,
  onCancel
}: {
  initial: CustomTrackerConfig | null
  onSave: (value: Draft) => Promise<void>
  onCancel: () => void
}): React.JSX.Element {
  const [name, setName] = useState(initial?.name ?? '')
  const [command, setCommand] = useState(initial?.command ?? '')
  const [args, setArgs] = useState((initial?.args ?? []).join('\n'))
  const [cwd, setCwd] = useState(initial?.cwd ?? '')
  const [env, setEnv] = useState(
    Object.entries(initial?.env ?? {})
      .map(([key, value]) => `${key}=${value}`)
      .join('\n')
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await onSave({
        ...(initial ? { id: initial.id } : {}),
        name: name.trim(),
        command: command.trim(),
        // One argument per line, so paths with spaces need no quoting.
        args: args.split('\n').filter((line) => line.trim() !== ''),
        cwd: cwd.trim() || null,
        env: parseEnv(env)
      })
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
  }

  const label = 'text-xs font-medium text-muted-foreground'
  return (
    <form
      className="space-y-2 rounded-md border border-border p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <label className="block space-y-1">
        <span className={label}>Name</span>
        <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8" />
      </label>
      <label className="block space-y-1">
        <span className={label}>Command</span>
        <Input
          value={command}
          placeholder="node"
          onChange={(e) => setCommand(e.target.value)}
          variant="code"
          className="h-8"
        />
      </label>
      <label className="block space-y-1">
        <span className={label}>Arguments, one per line</span>
        <Textarea
          value={args}
          rows={2}
          placeholder="/path/to/tracker.mjs"
          onChange={(e) => setArgs(e.target.value)}
          variant="code"
        />
      </label>
      <label className="block space-y-1">
        <span className={label}>Working folder (optional)</span>
        <Input
          value={cwd}
          onChange={(e) => setCwd(e.target.value)}
          variant="code"
          className="h-8"
        />
      </label>
      <label className="block space-y-1">
        <span className={label}>Environment, NAME=value per line (optional)</span>
        <Textarea value={env} rows={2} onChange={(e) => setEnv(e.target.value)} variant="code" />
      </label>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={busy || !name.trim() || !command.trim()}>
          Save
        </Button>
      </div>
    </form>
  )
}
