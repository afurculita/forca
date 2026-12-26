// Forca fork (FOR-545): every field of a task in one panel, opened from the task page's ⋯ menu:
// title, status and people, plan and links, description. Reuses the old task page's editors.
import { useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import type {
  FleetTask,
  TaskPatch,
  TrackerFields
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../../../fleet-trackers-client'
import { FleetTaskFieldsRow } from '../../../task-page/FleetTaskFieldsRow'
import { FleetTaskPlanningRow } from '../../../task-page/FleetTaskPlanning'
import { SectionLabel } from './task-page-parts'

export function TaskEditPanel({
  client,
  task,
  fields,
  planning,
  busy,
  onSave,
  onClose
}: {
  client: FleetTrackersClient
  task: FleetTask
  fields: TrackerFields
  planning: boolean
  busy: boolean
  onSave: (patch: TaskPatch) => Promise<boolean>
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [title, setTitle] = useState(task.title)
  const [body, setBody] = useState(task.descriptionMarkdown)
  const changed = title.trim() !== task.title || body !== task.descriptionMarkdown
  const save = () => {
    const patch: TaskPatch = {
      ...(title.trim() && title.trim() !== task.title ? { title: title.trim() } : {}),
      ...(body !== task.descriptionMarkdown ? { descriptionMarkdown: body } : {})
    }
    void onSave(patch).then((saved) => saved && onClose())
  }
  return (
    <section
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3"
      data-forca-task-edit
    >
      <SectionLabel>{t('fleet.taskPage.editTitle', 'Edit task')}</SectionLabel>
      <Input
        value={title}
        aria-label={t('fleet.taskPage.title', 'Title')}
        disabled={busy}
        onChange={(event) => setTitle(event.target.value)}
      />
      <FleetTaskFieldsRow
        task={task}
        fields={fields}
        editable
        allowNewPeople={task.ref.adapter === 'local'}
        busy={busy}
        onSave={(patch) => void onSave(patch)}
      />
      {planning ? (
        <FleetTaskPlanningRow
          client={client}
          task={task}
          busy={busy}
          onSave={(patch) => void onSave(patch)}
        />
      ) : null}
      <Textarea
        value={body}
        rows={8}
        aria-label={t('fleet.taskPage.description', 'Description')}
        disabled={busy}
        onChange={(event) => setBody(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onClose}>
          {t('fleet.taskPage.close', 'Close')}
        </Button>
        <Button size="sm" variant="outline" disabled={busy || !changed} onClick={save}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {t('fleet.taskPage.save', 'Save')}
        </Button>
      </div>
    </section>
  )
}
