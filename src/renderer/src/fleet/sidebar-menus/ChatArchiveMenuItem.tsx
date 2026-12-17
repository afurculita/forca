// Forca fork: Archive / Unarchive on a chat's menu. An archived chat leaves the Chats list until it
// does something again (fleet/spaces/chat-archive.ts).
import type React from 'react'
import { Archive, ArchiveRestore } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useChatArchive } from '../spaces/chat-archive-store'

export function ChatArchiveMenuItem({ paneKey }: { paneKey: string }): React.JSX.Element {
  const t = useTranslate()
  const archived = useChatArchive((state) => paneKey in state.archived)
  return archived ? (
    <DropdownMenuItem
      data-forca-chat-unarchive
      onSelect={() => useChatArchive.getState().unarchive([paneKey])}
    >
      <ArchiveRestore className="size-3.5" />
      {t('fleet.chatRow.unarchive', 'Unarchive')}
    </DropdownMenuItem>
  ) : (
    <DropdownMenuItem
      data-forca-chat-archive
      onSelect={() => useChatArchive.getState().archive(paneKey)}
    >
      <Archive className="size-3.5" />
      {t('components.settings.workspaceCleanup.rules.archive', 'Archive')}
    </DropdownMenuItem>
  )
}
