import { Sparkles } from 'lucide-react'
import { ContextMenuItem, ContextMenuShortcut } from '@/components/ui/context-menu'
import { DropdownMenuItem, DropdownMenuShortcut } from '@/components/ui/dropdown-menu'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import { retitleChat } from './retitle-chat'

export { chatTabOwner } from './retitle-chat'

const localHost = (): ExecutionHostId => LOCAL_EXECUTION_HOST_ID

/** Forca fork: asks AI for a new chat title, written from the whole conversation. */
export function RetitleWithAiMenuItem({
  sessionId,
  menuKind = 'dropdown',
  owner = localHost
}: {
  sessionId: string
  menuKind?: 'dropdown' | 'context'
  /** The chat's host, read when the item is picked. */
  owner?: () => ExecutionHostId | null
}): React.JSX.Element {
  const shortcut = useOptionalShortcutLabel('chat.retitle')
  const Item = menuKind === 'context' ? ContextMenuItem : DropdownMenuItem
  const Shortcut = menuKind === 'context' ? ContextMenuShortcut : DropdownMenuShortcut
  return (
    <Item onSelect={() => void retitleChat(sessionId, owner())}>
      <Sparkles className="size-3.5 shrink-0" />
      Re-title with AI
      {shortcut ? <Shortcut>{shortcut}</Shortcut> : null}
    </Item>
  )
}
