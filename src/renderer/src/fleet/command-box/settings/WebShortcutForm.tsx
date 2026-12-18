import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { SpaceInfo } from '@/fleet/spaces/space-data'
import {
  WEB_SHORTCUT_OPENS_IN,
  type WebShortcutOpensIn,
  type WebShortcutProblem
} from '../web-shortcuts'
import type { WebShortcutDraft } from '../web-shortcuts-store'
import { opensInLabel, problemLabel } from './web-shortcut-labels'

const EVERY_SPACE = '__every-space__'

/** Adds or edits one shortcut. `onSave` returns what is wrong, or null when it was saved. */
export function WebShortcutForm({
  initial,
  spaces,
  onSave,
  onCancel
}: {
  initial: WebShortcutDraft
  spaces: readonly SpaceInfo[]
  onSave: (draft: WebShortcutDraft) => WebShortcutProblem | null
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState(initial)
  const [problem, setProblem] = useState<WebShortcutProblem | null>(null)
  const change = (part: Partial<WebShortcutDraft>): void => {
    setDraft((current) => ({ ...current, ...part }))
    setProblem(null)
  }
  return (
    <form
      className="flex flex-col gap-2 rounded-md border border-border p-3"
      data-testid="web-shortcut-form"
      onSubmit={(event) => {
        event.preventDefault()
        const found = onSave(draft)
        setProblem(found)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onCancel()
        }
      }}
    >
      <div className="flex items-center gap-2">
        <Input
          aria-label={t('fleet.commandBox.keyword', 'Keyword')}
          placeholder={t('fleet.commandBox.keywordPlaceholder', 'gh')}
          value={draft.keyword}
          onChange={(event) => change({ keyword: event.target.value })}
          variant="code"
          className="h-7 w-20"
          autoFocus
        />
        <Input
          aria-label={t('fleet.commandBox.name', 'Name')}
          placeholder={t('fleet.commandBox.namePlaceholder', 'GitHub')}
          value={draft.name}
          onChange={(event) => change({ name: event.target.value })}
          className="h-7 flex-1"
        />
      </div>
      <Input
        aria-label={t('fleet.commandBox.url', 'Search address')}
        placeholder="https://github.com/search?q=%s"
        value={draft.url}
        onChange={(event) => change({ url: event.target.value })}
        variant="code"
        className="h-7"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={draft.opensIn}
          onValueChange={(value) => change({ opensIn: value as WebShortcutOpensIn })}
        >
          <SelectTrigger
            size="sm"
            className="w-40"
            aria-label={t('fleet.commandBox.opensIn', 'Opens in')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {WEB_SHORTCUT_OPENS_IN.map((place) => (
              <SelectItem key={place} value={place}>
                {opensInLabel(t, place)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={draft.spaceId ?? EVERY_SPACE}
          onValueChange={(value) => change({ spaceId: value === EVERY_SPACE ? null : value })}
        >
          <SelectTrigger
            size="sm"
            className="w-44"
            aria-label={t('fleet.commandBox.space', 'Space')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EVERY_SPACE}>
              {t('fleet.commandBox.everySpace', 'Every space')}
            </SelectItem>
            {spaces.map((space) => (
              <SelectItem key={space.id} value={space.id}>
                {space.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="flex-1" />
        <Button type="button" size="xs" variant="ghost" onClick={onCancel}>
          {t('fleet.commandBox.cancel', 'Cancel')}
        </Button>
        <Button type="submit" size="xs" variant="outline">
          {t('fleet.commandBox.save', 'Save')}
        </Button>
      </div>
      {problem ? (
        <p role="alert" className="text-xs text-destructive">
          {problemLabel(t, problem)}
        </p>
      ) : null}
    </form>
  )
}
