// Forca fork: one project's place for Local tasks in Settings: the app data folder, or Markdown
// files in a folder the user picks so git can track them (fleet/plans/task-trackers.md).
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  DEFAULT_LOCAL_TASK_FOLDER,
  type LocalKeys,
  type LocalStoreKind,
  type LocalStoreMove,
  type TrackerSource
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { LocalProjectKeys } from './LocalProjectKeys'

/** What the change did with the tasks, in a sentence. */
function moveNote(move: LocalStoreMove, t: Translate): string {
  const place = move.folder ?? t('fleet.localStore.appDataPlace', 'the app data folder')
  if (move.moved) {
    return t('fleet.localStore.moved', 'Moved {{count}} tasks to {{place}}.', {
      count: move.moved,
      place,
      defaultValue_one: 'Moved {{count}} task to {{place}}.'
    })
  }
  if (move.leftBehind) {
    return t(
      'fleet.localStore.leftBehind',
      '{{place}} already had {{found}} tasks, so the {{count}} tasks from before stayed where they were. Switch back to see them.',
      {
        place,
        found: move.found,
        count: move.leftBehind,
        defaultValue_one:
          '{{place}} already had {{found}} tasks, so the {{count}} task from before stayed where it was. Switch back to see it.'
      }
    )
  }
  return move.found
    ? t('fleet.localStore.showing', 'Now showing the {{count}} tasks in {{place}}.', {
        count: move.found,
        place,
        defaultValue_one: 'Now showing the {{count}} task in {{place}}.'
      })
    : t('fleet.localStore.goesIn', 'Tasks now go in {{place}}.', { place })
}

export function LocalProjectStore({
  client,
  project,
  kind,
  folder,
  keys,
  repoAllowed,
  canBrowse,
  disabled,
  onChanged
}: {
  client: FleetTrackersClient
  project: TrackerSource
  kind: LocalStoreKind
  /** The saved folder of a folder store. */
  folder: string
  keys: LocalKeys | undefined
  repoAllowed: boolean
  /** Only a local host can use this Mac's folder picker. */
  canBrowse: boolean
  disabled: boolean
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const shown = draft ?? folder

  const change = async (nextKind: LocalStoreKind, nextFolder: string | null): Promise<void> => {
    setError(null)
    setNote(null)
    setBusy(true)
    try {
      const move = await client.setLocalStore(project.id, nextKind, nextFolder)
      setDraft(null)
      setNote(moveNote(move, t))
      await onChanged()
    } catch (caught) {
      setError(errorText(caught))
    }
    // After the catch, not in a finally: React Compiler cannot compile try/finally.
    setBusy(false)
  }

  const browse = async (): Promise<void> => {
    const picked = await window.api.repos.pickDirectory()
    if (picked) {
      await change('repo', picked)
    }
  }

  return (
    <div className="space-y-1.5" data-local-store-project={project.id}>
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-sm text-foreground">{project.label}</span>
        <LocalProjectKeys
          client={client}
          project={project}
          keys={keys}
          disabled={disabled}
          onNote={setNote}
          onError={setError}
          onChanged={onChanged}
        />
        <Select
          value={kind}
          disabled={disabled || busy}
          onValueChange={(value) =>
            void change(value === 'repo' ? 'repo' : 'app', value === 'repo' ? folder : null)
          }
        >
          <SelectTrigger size="sm" className="w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="app">{t('fleet.localStore.appData', 'App data folder')}</SelectItem>
            <SelectItem value="repo" disabled={!repoAllowed}>
              {t('fleet.localStore.folder', 'Markdown files in a folder')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      {kind === 'repo' ? (
        <form
          className="flex items-center gap-2 pl-4"
          onSubmit={(event) => {
            event.preventDefault()
            void change('repo', shown)
          }}
        >
          <Input
            aria-label={t('fleet.localStore.folderLabel', 'Task folder for {{project}}', {
              project: project.label
            })}
            value={shown}
            placeholder={DEFAULT_LOCAL_TASK_FOLDER}
            disabled={disabled || busy}
            onChange={(event) => setDraft(event.target.value)}
            variant="code"
            className="h-7 flex-1"
          />
          <Button
            type="submit"
            size="xs"
            variant="outline"
            disabled={disabled || busy || shown.trim() === folder}
          >
            {t('fleet.localStore.save', 'Save')}
          </Button>
          {canBrowse ? (
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={disabled || busy}
              onClick={() => void browse()}
            >
              {t('fleet.localStore.choose', 'Choose…')}
            </Button>
          ) : null}
        </form>
      ) : null}
      {note ? <p className="pl-4 text-xs text-muted-foreground">{note}</p> : null}
      {error ? <p className="pl-4 text-xs text-destructive">{error}</p> : null}
    </div>
  )
}
