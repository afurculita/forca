// Forca fork (FOR-571): the fixed Tasks tab's right-click menu in the tab strip. It cannot be
// closed, moved, copied or opened elsewhere, so only "Close others" is left.
import type React from 'react'
import { CopyX } from 'lucide-react'
import { ContextMenuContent, ContextMenuItem } from '@/components/ui/context-menu'
import { useTranslate } from '@/i18n/use-translate'

export function TasksTabStripMenu({
  tabCount,
  onCloseOthers
}: {
  tabCount: number
  onCloseOthers: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <ContextMenuContent animation="none" className="min-w-[13rem] whitespace-nowrap">
      <ContextMenuItem onSelect={onCloseOthers} disabled={tabCount <= 1}>
        <CopyX className="size-3.5" />
        {t('components.tab.bar.BrowserTab.closeOthers', 'Close others')}
      </ContextMenuItem>
    </ContextMenuContent>
  )
}
