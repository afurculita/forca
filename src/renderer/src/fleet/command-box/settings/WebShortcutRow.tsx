import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type { WebShortcut } from '../web-shortcuts'
import { opensInLabel } from './web-shortcut-labels'

function host(url: string): string {
  try {
    return new URL(url.replace('%s', 'x')).host
  } catch {
    return url
  }
}

/** One shortcut in the list: keyword, name, site, where it opens, and its space. */
export function WebShortcutRow({
  shortcut,
  spaceName,
  onEdit,
  onHidden,
  onRemove
}: {
  shortcut: WebShortcut
  /** The space's name, '' for every space, or null when the space no longer exists. */
  spaceName: string | null
  onEdit: () => void
  onHidden: (hidden: boolean) => void
  onRemove: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const where =
    spaceName === null
      ? t('fleet.commandBox.goneSpace', 'A removed space')
      : spaceName || t('fleet.commandBox.everySpace', 'Every space')
  return (
    <div
      className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent/50"
      data-testid="web-shortcut-row"
      data-keyword={shortcut.keyword}
    >
      <code
        className={`min-w-12 ${shortcut.hidden ? 'opacity-50' : ''} rounded bg-muted px-1.5 py-0.5 text-center font-mono text-xs`}
      >
        {shortcut.keyword}
      </code>
      <div className={`min-w-0 flex-1 ${shortcut.hidden ? 'opacity-50' : ''}`}>
        <div className="truncate text-sm">{shortcut.name}</div>
        <div className="truncate text-xs text-muted-foreground">
          {host(shortcut.url)} · {opensInLabel(t, shortcut.opensIn)} · {where}
        </div>
      </div>
      <Button
        type="button"
        size="xs"
        variant="ghost-muted"
        aria-label={t('fleet.commandBox.edit', 'Edit {{keyword}}', { keyword: shortcut.keyword })}
        onClick={onEdit}
      >
        <Pencil className="size-3.5" />
      </Button>
      {shortcut.builtIn ? (
        <Button
          type="button"
          size="xs"
          variant="ghost-muted"
          aria-label={
            shortcut.hidden
              ? t('fleet.commandBox.show', 'Show {{keyword}}', { keyword: shortcut.keyword })
              : t('fleet.commandBox.hide', 'Hide {{keyword}}', { keyword: shortcut.keyword })
          }
          onClick={() => onHidden(!shortcut.hidden)}
        >
          {shortcut.hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
        </Button>
      ) : (
        <Button
          type="button"
          size="xs"
          variant="ghost-muted-destructive"
          aria-label={t('fleet.commandBox.delete', 'Delete {{keyword}}', {
            keyword: shortcut.keyword
          })}
          onClick={onRemove}
        >
          <Trash2 className="size-3.5" />
        </Button>
      )}
    </div>
  )
}
