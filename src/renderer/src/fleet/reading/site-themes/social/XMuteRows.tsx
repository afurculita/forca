// Forca fork: the X mute list in "Aa" (fleet/plans/essential-sites.md, "X reading tools",
// FOR-456): add a word, #topic or @handle; remove one. Kept on this computer (x-muted-store.ts).
import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useXMuted, xMutedList } from './x-muted-store'

export function XMuteRows(): React.JSX.Element {
  const t = useTranslate()
  const words = xMutedList(useXMuted((state) => state.words))
  const add = useXMuted((state) => state.add)
  const remove = useXMuted((state) => state.remove)
  const [draft, setDraft] = useState('')
  const [wrong, setWrong] = useState(false)
  const submit = (): void => {
    if (draft.trim() === '') {
      return
    }
    const ok = add(draft)
    setWrong(!ok)
    if (ok) {
      setDraft('')
    }
  }
  return (
    <div className="flex flex-col gap-1 pt-1" data-x-muted="">
      <div className="text-xs text-muted-foreground">
        {t('fleet.siteTheme.social.mutedTitle', 'Muted words')}
      </div>
      {words.map((word) => (
        <div key={word} className="flex items-center justify-between gap-3 text-xs">
          <span className="truncate">{word}</span>
          <button
            type="button"
            data-x-unmute={word}
            onClick={() => remove(word)}
            className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            {t('fleet.siteTheme.social.mutedRemove', 'Remove')}
          </button>
        </div>
      ))}
      <form
        className="flex items-center gap-2 text-xs"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <input
          data-x-mute-input=""
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
            setWrong(false)
          }}
          placeholder={t('fleet.siteTheme.social.mutedPlaceholder', 'Word, #topic or @handle')}
          aria-invalid={wrong}
          className="min-w-0 flex-1 rounded border border-border bg-transparent px-1.5 py-0.5 outline-none focus:border-ring aria-[invalid=true]:border-destructive"
        />
        <button
          type="submit"
          data-x-mute-add=""
          className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          {t('fleet.siteTheme.social.mutedAdd', 'Add')}
        </button>
      </form>
    </div>
  )
}
