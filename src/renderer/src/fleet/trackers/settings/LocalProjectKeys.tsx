// Forca fork: a project's task key prefix in Settings, like FOR in FOR-12
// (fleet/plans/task-keys-features.md, phase 1).
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { LocalKeys, TrackerSource } from '../../../../../shared/fleet/trackers/tracker-types'
import { keyNames } from '../../../../../shared/fleet/trackers/task-keys'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { useTranslate } from '@/i18n/use-translate'

export function LocalProjectKeys({
  client,
  project,
  keys,
  disabled,
  onNote,
  onError,
  onChanged
}: {
  client: FleetTrackersClient
  project: TrackerSource
  keys: LocalKeys | undefined
  disabled: boolean
  onNote: (note: string | null) => void
  onError: (error: string | null) => void
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const prefix = keys?.prefix ?? ''
  const shown = draft ?? prefix
  const changed = shown.trim() !== '' && shown.trim() !== prefix

  const save = async (): Promise<void> => {
    onError(null)
    onNote(null)
    setBusy(true)
    try {
      const saved = await client.setLocalPrefix(project.id, shown.trim())
      const [key, ...older] = keyNames(saved, 12)
      setDraft(null)
      onNote(
        t(
          'fleet.localKeys.saved',
          'Task keys now look like {{key}}. Old keys still work: {{older}}.',
          {
            key,
            older: older.join(', ')
          }
        )
      )
      await onChanged()
    } catch (caught) {
      onError(errorText(caught))
    }
    // After the catch, not in a finally: React Compiler cannot compile try/finally.
    setBusy(false)
  }

  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <Input
        aria-label={t('fleet.localKeys.label', 'Task key prefix for {{project}}', {
          project: project.label
        })}
        title={t('fleet.localKeys.hint', 'Letters in this project’s task keys, like FOR in FOR-12')}
        value={shown}
        maxLength={6}
        disabled={disabled || busy || !keys}
        onChange={(event) => setDraft(event.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
        variant="code"
        className="h-7 w-16"
      />
      <span className="text-xs text-muted-foreground">-12</span>
      {changed ? (
        <Button type="submit" size="xs" variant="outline" disabled={disabled || busy}>
          {t('fleet.localStore.save', 'Save')}
        </Button>
      ) : null}
    </form>
  )
}
