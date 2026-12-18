import { Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'

// Forca fork (fleet/plans/dev-pill.md, step 2): filters the dev panel's tiles as you type.

export function DevPanelSearch({
  value,
  onChange,
  inputRef
}: {
  value: string
  onChange: (value: string) => void
  inputRef: React.RefObject<HTMLInputElement | null>
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <label className="mb-2 flex h-7 items-center gap-2 rounded-md border border-border bg-background/60 px-2 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
      <Search className="size-3.5 shrink-0" />
      <input
        ref={inputRef}
        data-forca-dev-search=""
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t('fleet.devPanel.search', 'Search dev tools')}
        placeholder={t('fleet.devPanel.searchHint', 'Search dev tools…')}
        className="min-w-0 flex-1 bg-transparent text-[12px] text-foreground outline-none placeholder:text-muted-foreground"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            return
          }
          // The menu would take letters as a jump to an item: keep them in the field.
          event.stopPropagation()
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            event.currentTarget
              .closest('[role="menu"]')
              ?.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')
              ?.focus()
          }
        }}
      />
    </label>
  )
}
