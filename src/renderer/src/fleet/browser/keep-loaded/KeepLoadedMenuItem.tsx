import { Zap, ZapOff } from 'lucide-react'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useKeepLoaded } from './keep-loaded-store'

/**
 * Forca fork: a browser tab's "Keep loaded". Out of sight, a page is paused after five minutes and
 * freed by Memory Saver after hours unseen; a kept one is neither, for pages that must keep running.
 */
export function KeepLoadedMenuItem({
  browserTabId,
  menuKind = 'context'
}: {
  browserTabId: string
  menuKind?: 'context' | 'dropdown'
}): React.JSX.Element {
  const kept = useKeepLoaded((state) => Boolean(state.kept[browserTabId]))
  const Item = menuKind === 'context' ? ContextMenuItem : DropdownMenuItem
  return (
    <Item
      data-forca-keep-loaded={kept ? 'on' : 'off'}
      onSelect={() => useKeepLoaded.getState().set(browserTabId, !kept)}
    >
      {kept ? <ZapOff className="size-3.5" /> : <Zap className="size-3.5" />}
      {kept ? 'Stop keeping loaded' : 'Keep loaded'}
    </Item>
  )
}
