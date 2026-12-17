import React from 'react'
import { Copy, FolderOpen, LogOut, SquareArrowOutUpRight } from 'lucide-react'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { openWorktreePath } from '@/components/sidebar/workspace-actions/open/WorktreeOpenInMenu'
import { useTranslate } from '@/i18n/use-translate'

/** Right-click menu for a folder row in a space: open it, show it in Finder, copy its path, remove it. */
export function FolderRowMenu({
  path,
  connectionId,
  onOpen,
  onRemove,
  children
}: {
  path: string | null
  connectionId?: string | null
  onOpen?: () => void
  /** Only for folders the space can let go of; the space's own folder has none. */
  onRemove?: () => void
  children: React.ReactElement
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent animation="none" className="min-w-48">
        {onOpen ? (
          <ContextMenuItem onSelect={onOpen}>
            <SquareArrowOutUpRight className="size-3.5" />
            {t('fleet.spaces.menu.open', 'Open')}
          </ContextMenuItem>
        ) : null}
        {path ? (
          <>
            <ContextMenuItem
              onSelect={() =>
                void openWorktreePath({
                  target: 'file-manager',
                  worktreePath: path,
                  connectionId,
                  subject: 'path'
                })
              }
            >
              <FolderOpen className="size-3.5" />
              {t('auto.components.settings.CliSection.6f894ef9c2', 'Show in Finder')}
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => window.api.ui.writeClipboardText(path)}>
              <Copy className="size-3.5" />
              {t('fleet.spaces.menu.copyPath', 'Copy Path')}
            </ContextMenuItem>
          </>
        ) : null}
        {onRemove ? (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onSelect={onRemove}>
              <LogOut className="size-3.5" />
              {t('fleet.spaces.menu.removeFolder', 'Remove from Space…')}
            </ContextMenuItem>
          </>
        ) : null}
      </ContextMenuContent>
    </ContextMenu>
  )
}
