import type { ReactNode } from 'react'
import { Check, RotateCcw, Trash2 } from 'lucide-react'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { useTranslate } from '@/i18n/use-translate'
import { CopyLinkMenuItem } from '@/fleet/forca-url/copy-link/CopyLinkMenuItem'

export function ThreadMenu({
  disabled,
  children,
  done,
  action,
  onToggle,
  onDelete,
  link
}: {
  disabled?: boolean
  children: ReactNode
  done: boolean
  action: string
  onToggle?: () => void
  onDelete: () => void
  link?: string | null
}) {
  const t = useTranslate()
  const Icon = done ? RotateCcw : Check
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div>{children}</div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <CopyLinkMenuItem url={link ?? null} menuKind="context" />
        {onToggle && (
          <>
            <ContextMenuItem onSelect={onToggle}>
              <Icon />
              {action}
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}
        <ContextMenuItem disabled={disabled} variant="destructive" onSelect={onDelete}>
          <Trash2 />
          {t('threads.delete', 'Delete thread')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
