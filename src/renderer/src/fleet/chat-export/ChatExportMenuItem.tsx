import { Braces, FileDown, FileText } from 'lucide-react'
import {
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger
} from '@/components/ui/context-menu'
import { canExportChat, runChatExport, type ChatExportSubject } from './run-chat-export'

/**
 * Forca fork: "Export chat…" in a native chat tab's right-click menu. Saves the whole chat as
 * Markdown or JSON through the save dialog. Renders nothing for a terminal tab or in a browser.
 */
export function ChatExportMenuItem({
  worktreeId,
  unifiedTabId,
  nativeChat
}: {
  worktreeId: string
  unifiedTabId: string
  nativeChat: Pick<ChatExportSubject, 'sessionId' | 'agent'> | undefined
}): React.JSX.Element | null {
  if (!nativeChat || !canExportChat()) {
    return null
  }
  const chat: ChatExportSubject = { worktreeId, unifiedTabId, ...nativeChat }
  return (
    <ContextMenuSub>
      <ContextMenuSubTrigger className="[&>svg:last-child]:size-3.5">
        <FileDown className="size-3.5 shrink-0" />
        Export chat…
      </ContextMenuSubTrigger>
      <ContextMenuSubContent animation="none" className="min-w-[10rem] whitespace-nowrap">
        <ContextMenuItem onSelect={() => void runChatExport(chat, 'markdown')}>
          <FileText className="size-3.5 shrink-0" />
          Markdown (.md)
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => void runChatExport(chat, 'json')}>
          <Braces className="size-3.5 shrink-0" />
          JSON (.json)
        </ContextMenuItem>
      </ContextMenuSubContent>
    </ContextMenuSub>
  )
}
